"""Pandas & NumPy analytics engine computed strictly from stored PostgreSQL/ORM records."""

from __future__ import annotations

from datetime import timedelta
from typing import Optional

import numpy as np
import pandas as pd
from django.utils import timezone

from apps.eco_challenges.models import UserChallenge
from apps.marketplace.models import MaterialOffer
from apps.pickups.models import PickupRequest
from apps.reports.models import WasteProblemReport
from apps.reports.services import aggregate_hotspots
from apps.waste_classification.models import ClassificationResult, WasteScan

from .models import AdminInsightDismissal

RECYCLABLE_STATUSES = {"recyclable", "conditionally_recyclable", "special_recyclable", "compostable", "reusable_or_recyclable"}


def compute_analytics_overview(*, user=None) -> dict:
    """Compute platform or user-scoped overview metrics from actual stored records."""
    scans_qs = WasteScan.objects.filter(status=WasteScan.Status.CLASSIFIED).select_related(
        "result__category", "result__user_corrected_category"
    )
    pickups_qs = PickupRequest.objects.all()
    reports_qs = WasteProblemReport.objects.all()
    challenges_qs = UserChallenge.objects.all()
    offers_qs = MaterialOffer.objects.all()

    if user is not None:
        scans_qs = scans_qs.filter(user=user)
        pickups_qs = pickups_qs.filter(user=user)
        reports_qs = reports_qs.filter(reporter=user)
        challenges_qs = challenges_qs.filter(user=user)
        offers_qs = offers_qs.filter(owner=user)

    scan_rows = [
        {
            "id": s.id,
            "recyclability_status": s.result.recyclability_status if hasattr(s, "result") else "unknown",
            "category": s.result.effective_category.name if hasattr(s, "result") else "Unknown",
            "confidence": s.result.confidence_score if hasattr(s, "result") else 0.0,
            "created_at": s.created_at,
        }
        for s in scans_qs
    ]

    if scan_rows:
        df = pd.DataFrame(scan_rows)
        total_scans = int(len(df))
        recyclable_count = int(df["recyclability_status"].isin(RECYCLABLE_STATUSES).sum())
        non_recyclable_count = total_scans - recyclable_count
        avg_confidence = round(float(np.mean(df["confidence"].to_numpy())), 4)
    else:
        total_scans = 0
        recyclable_count = 0
        non_recyclable_count = 0
        avg_confidence = 0.0

    recyclable_rate = round((recyclable_count / total_scans) * 100, 1) if total_scans > 0 else 0.0

    return {
        "scope": "personal" if user is not None else "platform",
        "total_scans": total_scans,
        "recyclable_objects": recyclable_count,
        "non_recyclable_objects": non_recyclable_count,
        "recyclable_rate_percent": recyclable_rate,
        "mean_classification_confidence": avg_confidence,
        "pickup_requests": {
            "total": pickups_qs.count(),
            "open": pickups_qs.exclude(
                status__in=[PickupRequest.Status.COMPLETED, PickupRequest.Status.CANCELLED, PickupRequest.Status.REJECTED]
            ).count(),
            "completed": pickups_qs.filter(status=PickupRequest.Status.COMPLETED).count(),
        },
        "waste_reports": {
            "total": reports_qs.count(),
            "open": reports_qs.exclude(
                status__in=[WasteProblemReport.Status.RESOLVED, WasteProblemReport.Status.REJECTED_DUPLICATE]
            ).count(),
            "resolved": reports_qs.filter(status=WasteProblemReport.Status.RESOLVED).count(),
        },
        "material_offers": {
            "total": offers_qs.count(),
            "available": offers_qs.filter(status=MaterialOffer.Status.AVAILABLE).count(),
        },
        "eco_challenges": {
            "joined": challenges_qs.count(),
            "completed": challenges_qs.filter(status=UserChallenge.Status.COMPLETED).count(),
        },
        "data_note": "All metrics reflect actual stored database records. No CO2 or environmental-impact savings are estimated.",
    }


def compute_category_distribution(*, user=None) -> dict:
    """Compute waste category and material distributions using Pandas."""
    qs = ClassificationResult.objects.select_related("category", "user_corrected_category", "scan")
    if user is not None:
        qs = qs.filter(scan__user=user)

    rows = [
        {
            "category": r.effective_category.name,
            "category_slug": r.effective_category.slug,
            "material": r.main_material,
        }
        for r in qs
    ]
    if not rows:
        return {"by_category": [], "by_material": [], "total_classified": 0}

    df = pd.DataFrame(rows)
    total = int(len(df))

    cat_counts = df.groupby(["category", "category_slug"]).size().reset_index(name="count")
    cat_counts["percentage"] = np.round((cat_counts["count"] / total) * 100.0, 2)
    cat_counts = cat_counts.sort_values("count", ascending=False)

    mat_counts = df.groupby("material").size().reset_index(name="count").sort_values("count", ascending=False).head(10)

    return {
        "total_classified": total,
        "by_category": cat_counts.to_dict(orient="records"),
        "by_material": mat_counts.to_dict(orient="records"),
    }


def compute_activity_timeseries(*, days: int = 30, user=None) -> dict:
    """Compute daily and monthly scan/pickup/report activity series using Pandas."""
    now = timezone.now()
    since = now - timedelta(days=days)

    scans_qs = WasteScan.objects.filter(created_at__gte=since)
    pickups_qs = PickupRequest.objects.filter(created_at__gte=since)
    reports_qs = WasteProblemReport.objects.filter(created_at__gte=since)
    if user is not None:
        scans_qs = scans_qs.filter(user=user)
        pickups_qs = pickups_qs.filter(user=user)
        reports_qs = reports_qs.filter(reporter=user)

    def _daily_counts(qs, label: str) -> pd.DataFrame:
        dates = list(qs.values_list("created_at", flat=True))
        if not dates:
            return pd.DataFrame(columns=["date", label])
        s = pd.Series(pd.to_datetime(dates)).dt.tz_convert("UTC").dt.strftime("%Y-%m-%d")
        return s.value_counts().rename_axis("date").reset_index(name=label)

    date_index = pd.date_range(end=now.date(), periods=min(days, 30), freq="D").strftime("%Y-%m-%d")
    base_df = pd.DataFrame({"date": date_index})

    for qs, col in [(scans_qs, "scans"), (pickups_qs, "pickups"), (reports_qs, "reports")]:
        merged = base_df.merge(_daily_counts(qs, col), on="date", how="left")
        base_df[col] = pd.to_numeric(merged[col], errors="coerce").fillna(0).astype(int)

    # Monthly aggregation across all available scans
    all_scans = list(
        (WasteScan.objects.filter(user=user) if user else WasteScan.objects.all()).values_list("created_at", flat=True)
    )
    if all_scans:
        m_series = pd.Series(pd.to_datetime(all_scans)).dt.tz_convert("UTC").dt.strftime("%Y-%m")
        monthly = (
            m_series.value_counts().rename_axis("month").reset_index(name="scans").sort_values("month").to_dict("records")
        )
    else:
        monthly = []

    return {
        "daily": base_df.to_dict(orient="records"),
        "monthly": monthly,
    }


def compute_municipal_overview(*, admin_user, city: Optional[str] = None) -> dict:
    """Compute real operational indicators and factual period comparisons for municipal/admin dashboards."""
    now = timezone.now()
    overdue_cutoff = now - timedelta(days=7)

    reports_qs = WasteProblemReport.objects.all()
    pickups_qs = PickupRequest.objects.all()
    if city:
        reports_qs = reports_qs.filter(city__icontains=city)
        pickups_qs = pickups_qs.filter(city__icontains=city)

    total_reports = reports_qs.count()
    open_reports = reports_qs.exclude(
        status__in=[WasteProblemReport.Status.RESOLVED, WasteProblemReport.Status.REJECTED_DUPLICATE]
    )
    overdue_reports = open_reports.filter(created_at__lt=overdue_cutoff).count()

    resolved_reports = reports_qs.filter(status=WasteProblemReport.Status.RESOLVED, resolved_at__isnull=False)
    res_hours = [
        (r.resolved_at - r.created_at).total_seconds() / 3600.0
        for r in resolved_reports
        if r.resolved_at and r.created_at
    ]
    avg_report_resolution_hours = round(float(np.mean(res_hours)), 2) if res_hours else None

    total_pickups = pickups_qs.count()
    completed_pickups = pickups_qs.filter(status=PickupRequest.Status.COMPLETED)
    pickup_completion_rate = round((completed_pickups.count() / total_pickups) * 100.0, 1) if total_pickups > 0 else 0.0
    pickup_hours = [
        (p.completed_at - p.created_at).total_seconds() / 3600.0
        for p in completed_pickups
        if p.completed_at and p.created_at
    ]
    avg_pickup_completion_hours = round(float(np.mean(pickup_hours)), 2) if pickup_hours else None

    # Breakdown by category & area using Pandas
    report_rows = list(reports_qs.values("report_type", "city", "area_name", "status"))
    if report_rows:
        rdf = pd.DataFrame(report_rows)
        by_category = (
            rdf.groupby("report_type").size().reset_index(name="count").sort_values("count", ascending=False).to_dict("records")
        )
        rdf["area_label"] = rdf["area_name"].replace("", "Unspecified Area")
        by_area = (
            rdf.groupby(["city", "area_label"]).size().reset_index(name="count").sort_values("count", ascending=False).head(10).to_dict("records")
        )
    else:
        by_category = []
        by_area = []

    # Period-over-period factual insights (last 7 days vs prior 7 days)
    cur_start = now - timedelta(days=7)
    prev_start = now - timedelta(days=14)
    cur_count = reports_qs.filter(created_at__gte=cur_start).count()
    prev_count = reports_qs.filter(created_at__gte=prev_start, created_at__lt=cur_start).count()

    dismissed_keys = set(
        AdminInsightDismissal.objects.filter(admin_user=admin_user).values_list("insight_key", flat=True)
    )
    insights = []
    period_label = f"{cur_start.date().isoformat()} to {now.date().isoformat()} vs {prev_start.date().isoformat()} to {cur_start.date().isoformat()}"
    if cur_count > prev_count and "report_volume_increase_7d" not in dismissed_keys:
        insights.append(
            {
                "key": "report_volume_increase_7d",
                "title": "Report volume increased compared with the prior 7-day period",
                "detail": f"Recorded {cur_count} reports in the current 7-day window compared with {prev_count} in the prior 7-day window.",
                "comparison_period": period_label,
                "source": "database_aggregation",
            }
        )
    if overdue_reports > 0 and "overdue_open_reports" not in dismissed_keys:
        insights.append(
            {
                "key": "overdue_open_reports",
                "title": f"{overdue_reports} report(s) have remained open for more than 7 days",
                "detail": "Based on actual submission timestamps for non-resolved, non-duplicate reports.",
                "comparison_period": f"Submitted before {overdue_cutoff.date().isoformat()}",
                "source": "database_aggregation",
            }
        )

    return {
        "reports": {
            "total": total_reports,
            "submitted": reports_qs.filter(status=WasteProblemReport.Status.SUBMITTED).count(),
            "reviewed": reports_qs.filter(status=WasteProblemReport.Status.REVIEWED).count(),
            "assigned": reports_qs.filter(status=WasteProblemReport.Status.ASSIGNED).count(),
            "in_progress": reports_qs.filter(status=WasteProblemReport.Status.IN_PROGRESS).count(),
            "resolved": resolved_reports.count(),
            "rejected_duplicate": reports_qs.filter(status=WasteProblemReport.Status.REJECTED_DUPLICATE).count(),
            "open": open_reports.count(),
            "overdue_7d": overdue_reports,
            "avg_resolution_hours": avg_report_resolution_hours,
            "by_category": by_category,
            "by_area": by_area,
        },
        "pickups": {
            "total": total_pickups,
            "completed": completed_pickups.count(),
            "open": pickups_qs.exclude(
                status__in=[PickupRequest.Status.COMPLETED, PickupRequest.Status.CANCELLED, PickupRequest.Status.REJECTED]
            ).count(),
            "completion_rate_percent": pickup_completion_rate,
            "avg_completion_hours": avg_pickup_completion_hours,
        },
        "hotspots": aggregate_hotspots(city=city)[:10],
        "insights": insights,
    }
