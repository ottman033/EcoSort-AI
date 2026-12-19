"""Python services for report privacy obfuscation, explainable priority, duplicate detection, and hotspots."""

from __future__ import annotations

from datetime import timedelta
from typing import Optional, Tuple

from django.utils import timezone

from ai.vision.classifier import cosine_similarity
from apps.recycling_locations.services import haversine_km

from .models import WasteProblemReport

TYPE_BASE_SEVERITY = {
    WasteProblemReport.ReportType.ELECTRONIC_HAZARDOUS: 30.0,
    WasteProblemReport.ReportType.ILLEGAL_DUMPING: 28.0,
    WasteProblemReport.ReportType.ACCUMULATION_HOTSPOT: 24.0,
    WasteProblemReport.ReportType.OVERFLOWING_BIN: 20.0,
    WasteProblemReport.ReportType.CONSTRUCTION_DEBRIS: 18.0,
    WasteProblemReport.ReportType.ABANDONED_BULKY: 14.0,
    WasteProblemReport.ReportType.OTHER: 10.0,
}

URGENCY_WEIGHTS = {
    WasteProblemReport.Urgency.LOW: 5.0,
    WasteProblemReport.Urgency.MEDIUM: 15.0,
    WasteProblemReport.Urgency.HIGH: 25.0,
}


def obfuscate_coordinates(lat: Optional[float], lng: Optional[float]) -> Tuple[Optional[float], Optional[float]]:
    """Round coordinates to ~1.1km public precision to protect exact residential privacy."""
    if lat is None or lng is None:
        return None, None
    return round(float(lat), 2), round(float(lng), 2)


def compute_explainable_priority(report: WasteProblemReport) -> Tuple[float, dict]:
    """Compute transparent, factorized priority score from stored report attributes."""
    now = timezone.now()
    created = report.created_at or now
    age_hours = max(0.0, (now - created).total_seconds() / 3600.0)

    severity_pts = TYPE_BASE_SEVERITY.get(report.report_type, 10.0)
    urgency_pts = URGENCY_WEIGHTS.get(report.urgency, 15.0)
    evidence_pts = 10.0 if report.photo else 0.0
    age_pts = min(15.0, round(age_hours * 0.25, 2))

    # Count nearby or same-area recent reports (last 14 days)
    window_start = now - timedelta(days=14)
    recent_candidates = WasteProblemReport.objects.filter(
        city__iexact=report.city,
        created_at__gte=window_start,
    ).exclude(pk=report.pk).exclude(status=WasteProblemReport.Status.REJECTED_DUPLICATE)

    repeat_count = 0
    for other in recent_candidates:
        same_area = bool(report.area_name and other.area_name and report.area_name.lower() == other.area_name.lower())
        close_geo = (
            report.latitude is not None
            and report.longitude is not None
            and other.latitude is not None
            and other.longitude is not None
            and haversine_km(report.latitude, report.longitude, other.latitude, other.longitude) <= 0.6
        )
        if same_area or close_geo:
            repeat_count += 1

    repeat_pts = min(20.0, repeat_count * 5.0)
    total = round(min(100.0, severity_pts + urgency_pts + evidence_pts + age_pts + repeat_pts), 2)

    explanation = {
        "total_score": total,
        "factors": {
            "report_type_severity": severity_pts,
            "reported_urgency": urgency_pts,
            "photo_evidence": evidence_pts,
            "open_age_hours": round(age_hours, 1),
            "age_factor": age_pts,
            "nearby_repeat_reports_14d": repeat_count,
            "repeat_factor": repeat_pts,
        },
        "disclaimer": "Priority is computed transparently from report severity, urgency, photo evidence, age, and recent nearby reports.",
    }
    return total, explanation


def detect_suspected_duplicate(report: WasteProblemReport) -> Tuple[Optional[WasteProblemReport], str]:
    """Identify potential duplicate reports via distance/time/category and optional CLIP embedding similarity."""
    window_start = timezone.now() - timedelta(days=7)
    candidates = (
        WasteProblemReport.objects.filter(
            city__iexact=report.city,
            report_type=report.report_type,
            created_at__gte=window_start,
        )
        .exclude(pk=report.pk)
        .exclude(status__in=[WasteProblemReport.Status.RESOLVED, WasteProblemReport.Status.REJECTED_DUPLICATE])
        .order_by("-created_at")[:25]
    )

    for candidate in candidates:
        reasons = []
        dist_match = False
        if (
            report.latitude is not None
            and report.longitude is not None
            and candidate.latitude is not None
            and candidate.longitude is not None
        ):
            dist_km = haversine_km(report.latitude, report.longitude, candidate.latitude, candidate.longitude)
            if dist_km <= 0.4:
                dist_match = True
                reasons.append(f"Within {dist_km} km of Report #{candidate.id}")
        elif report.area_name and candidate.area_name and report.area_name.lower() == candidate.area_name.lower():
            dist_match = True
            reasons.append(f"Same neighborhood '{report.area_name}' and category within 7 days")

        if not dist_match:
            continue

        if report.image_embedding and candidate.image_embedding:
            sim = cosine_similarity(report.image_embedding, candidate.image_embedding)
            if sim >= 0.85:
                reasons.append(f"High visual CLIP similarity ({sim:.2f})")
            else:
                reasons.append(f"Visual similarity checked ({sim:.2f})")

        return candidate, "; ".join(reasons)

    return None, ""


def aggregate_hotspots(city: Optional[str] = None) -> list[dict]:
    """Aggregate active/recent reports into area hotspots from actual stored records."""
    qs = WasteProblemReport.objects.exclude(status=WasteProblemReport.Status.REJECTED_DUPLICATE)
    if city:
        qs = qs.filter(city__icontains=city.strip())

    buckets: dict[tuple[str, str], dict] = {}
    for r in qs:
        area_key = r.area_name.strip() or "Unspecified Area"
        key = (r.city.strip(), area_key)
        if key not in buckets:
            buckets[key] = {
                "city": r.city,
                "area_name": area_key,
                "report_count": 0,
                "open_count": 0,
                "avg_priority": 0.0,
                "priority_sum": 0.0,
                "lat": r.privacy_obfuscated_lat,
                "lng": r.privacy_obfuscated_lng,
                "categories": {},
            }
        b = buckets[key]
        b["report_count"] += 1
        if r.status != WasteProblemReport.Status.RESOLVED:
            b["open_count"] += 1
        b["priority_sum"] += r.priority_score
        b["categories"][r.report_type] = b["categories"].get(r.report_type, 0) + 1
        if b["lat"] is None and r.privacy_obfuscated_lat is not None:
            b["lat"] = r.privacy_obfuscated_lat
            b["lng"] = r.privacy_obfuscated_lng

    hotspots = []
    for b in buckets.values():
        b["avg_priority"] = round(b["priority_sum"] / b["report_count"], 2)
        del b["priority_sum"]
        hotspots.append(b)

    hotspots.sort(key=lambda h: (h["open_count"], h["report_count"], h["avg_priority"]), reverse=True)
    return hotspots
