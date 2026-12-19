"""Modular Python tools for the Autonomous EcoSort AI Environmental Agent."""

from __future__ import annotations

from typing import Any, Dict, Optional

import pandas as pd
from django.db.models import Q

from ai.vision.classifier import VisionModelUnavailableError
from apps.eco_challenges.models import EcoChallenge, UserChallenge
from apps.environmental_analytics.services import compute_analytics_overview
from apps.recycling.models import RecyclingRule, WasteCategory, WasteMaterial
from apps.recycling_locations.services import search_recycling_centers
from apps.waste_classification.models import WasteScan
from apps.waste_classification.services import classify_and_store_scan


def classify_waste(*, user, image_file=None, scan_id: Optional[int] = None, city: str = "") -> Dict[str, Any]:
    """Tool 1: Classify a supplied image or retrieve an existing authorized WasteScan."""
    if scan_id is not None:
        scan = (
            WasteScan.objects.filter(pk=scan_id, user=user)
            .select_related("result__category", "result__user_corrected_category")
            .first()
        )
        if scan is None or not hasattr(scan, "result"):
            return {"ok": False, "error": f"No classified scan #{scan_id} found for your account."}
        res = scan.result
        return {
            "ok": True,
            "scan_id": scan.id,
            "detected_object": res.detected_object,
            "main_material": res.main_material,
            "category_slug": res.effective_category.slug,
            "category_name": res.effective_category.name,
            "confidence_score": res.confidence_score,
            "confidence_tier": res.confidence_tier,
            "recyclability_status": res.recyclability_status,
            "uncertainty_message": res.uncertainty_message,
        }

    if image_file is None:
        return {"ok": False, "error": "No image or scan_id provided to classify_waste."}

    try:
        scan = classify_and_store_scan(user=user, uploaded_file=image_file, city=city)
    except VisionModelUnavailableError as exc:
        return {"ok": False, "error": str(exc)}
    except Exception as exc:
        return {"ok": False, "error": f"Image validation or classification failed: {exc}"}

    res = scan.result
    return {
        "ok": True,
        "scan_id": scan.id,
        "detected_object": res.detected_object,
        "main_material": res.main_material,
        "category_slug": res.category.slug,
        "category_name": res.category.name,
        "confidence_score": res.confidence_score,
        "confidence_tier": res.confidence_tier,
        "recyclability_status": res.recyclability_status,
        "uncertainty_message": res.uncertainty_message,
    }


def retrieve_recycling_rules(*, category_slug: str, city: str = "") -> Dict[str, Any]:
    """Tool 2: Retrieve structured recycling rules separating official local rules from general/demo guidance."""
    if not category_slug:
        return {"ok": False, "error": "category_slug is required."}

    cat = WasteCategory.objects.filter(Q(slug__iexact=category_slug) | Q(name__iexact=category_slug)).first()
    if cat is None:
        return {"ok": False, "error": f"Unknown waste category '{category_slug}'."}

    materials = list(
        WasteMaterial.objects.filter(category=cat).values(
            "name",
            "recyclable",
            "preparation_instructions",
            "sorting_instructions",
            "common_mistakes",
            "special_disposal_requirements",
        )
    )
    rules_qs = RecyclingRule.objects.filter(category=cat, is_active=True)
    if city:
        rules_qs = rules_qs.filter(Q(city__iexact=city) | Q(city=""))

    rules = list(
        rules_qs.values(
            "title",
            "city",
            "rule_source_type",
            "source_attribution",
            "instructions",
            "preparation_steps",
            "prohibited_items",
        )
    )
    has_official = any(r["rule_source_type"] == RecyclingRule.SourceType.OFFICIAL_LOCAL for r in rules)
    return {
        "ok": True,
        "category_slug": cat.slug,
        "category_name": cat.name,
        "recyclable_default": cat.recyclable_default,
        "hazard_level": cat.hazard_level,
        "has_official_local_regulation": has_official,
        "materials": materials,
        "rules": rules,
    }


def find_recycling_centers(
    *, material: Optional[str] = None, city: Optional[str] = None, verified_only: bool = False
) -> Dict[str, Any]:
    """Tool 3: Search recycling centers accepting a specific waste material/category."""
    centers = search_recycling_centers(city=city, material=material, verified_only=verified_only)
    return {
        "ok": True,
        "count": len(centers),
        "city_filter": city or "",
        "material_filter": material or "",
        "centers": centers[:5],
        "contains_demo_data": any(c.get("is_demo_data") for c in centers),
    }


def analyze_user_history(*, user) -> Dict[str, Any]:
    """Tool 6: Analyze historical user scans with Pandas to detect waste patterns."""
    scans = list(
        WasteScan.objects.filter(user=user, status=WasteScan.Status.CLASSIFIED)
        .select_related("result__category", "result__user_corrected_category")
        .order_by("-created_at")
    )
    overview = compute_analytics_overview(user=user)
    if not scans:
        return {
            "ok": True,
            "has_history": False,
            "overview": overview,
            "top_categories": [],
            "message": "No classified scans recorded yet for this account.",
        }

    rows = [
        {
            "category": s.result.effective_category.name,
            "category_slug": s.result.effective_category.slug,
            "recyclability_status": s.result.recyclability_status,
            "confidence": s.result.confidence_score,
        }
        for s in scans
        if hasattr(s, "result")
    ]
    df = pd.DataFrame(rows)
    cat_counts = (
        df.groupby(["category", "category_slug"])
        .size()
        .reset_index(name="count")
        .sort_values("count", ascending=False)
        .to_dict("records")
    )
    return {
        "ok": True,
        "has_history": True,
        "overview": overview,
        "top_categories": cat_counts[:5],
        "most_frequent_category": cat_counts[0] if cat_counts else None,
    }


def generate_recommendations(*, user, category_slug: Optional[str] = None) -> Dict[str, Any]:
    """Tool 5: Generate personalized recommendations grounded in user history and material guidance."""
    history = analyze_user_history(user=user)
    target_slug = category_slug
    if not target_slug and history.get("most_frequent_category"):
        target_slug = history["most_frequent_category"]["category_slug"]

    recommendations = []
    if target_slug:
        rules_res = retrieve_recycling_rules(category_slug=target_slug)
        if rules_res.get("ok"):
            for mat in rules_res.get("materials", [])[:2]:
                if mat.get("preparation_instructions"):
                    recommendations.append(
                        f"Preparation ({mat['name']}): {mat['preparation_instructions']}"
                    )
                if mat.get("common_mistakes"):
                    recommendations.append(f"Avoid common mistake: {mat['common_mistakes']}")
            if target_slug == "plastic":
                recommendations.append("Switch to a refillable bottle and reusable shopping bags to reduce single-use plastic.")
            elif target_slug in {"batteries", "electronic", "hazardous"}:
                recommendations.append("Keep hazardous/electronic items separate from household bins and use dedicated drop-off points.")

    if history.get("has_history"):
        ov = history["overview"]
        recommendations.append(
            f"Based on your {ov['total_scans']} recorded scan(s), {ov['recyclable_objects']} were recyclable/recoverable."
        )
    else:
        recommendations.append("Scan your everyday items in the AI Waste Scanner to build personalized sorting insights.")

    return {
        "ok": True,
        "target_category": target_slug or "general",
        "recommendations": recommendations,
        "grounded_in_user_history": history.get("has_history", False),
    }


def create_eco_challenge(*, user, category_slug: Optional[str] = None) -> Dict[str, Any]:
    """Tool 7: Match or enroll the user in an appropriate environmental challenge."""
    qs = EcoChallenge.objects.filter(is_active=True)
    challenge = None
    if category_slug:
        challenge = qs.filter(target_category__slug__iexact=category_slug).first()
    if challenge is None:
        challenge = qs.first()
    if challenge is None:
        return {"ok": False, "error": "No active eco challenges are currently available."}

    uc, created = UserChallenge.objects.get_or_create(user=user, challenge=challenge)
    return {
        "ok": True,
        "challenge_id": challenge.id,
        "title": challenge.title,
        "frequency": challenge.frequency,
        "points": challenge.points,
        "verification_mode": challenge.verification_mode,
        "already_joined": not created,
        "status": uc.status,
    }


def save_scan_result(*, user, scan_id: int) -> Dict[str, Any]:
    """Tool 8: Verify and confirm persisted WasteScan + ClassificationResult record for the user."""
    scan = WasteScan.objects.filter(pk=scan_id, user=user).select_related("result__category").first()
    if scan is None:
        return {"ok": False, "error": f"Authorized scan #{scan_id} not found."}
    if scan.status != WasteScan.Status.CLASSIFIED or not hasattr(scan, "result"):
        return {"ok": False, "error": f"Scan #{scan_id} has not been successfully classified."}
    return {
        "ok": True,
        "scan_id": scan.id,
        "saved": True,
        "category": scan.result.effective_category.name,
        "confidence_tier": scan.result.confidence_tier,
    }
