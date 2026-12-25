"""Service layer orchestrating image validation, CV inference, and knowledge retrieval."""

from __future__ import annotations

import io
from typing import Optional

from django.db import transaction
from PIL import Image

from ai.vision.classifier import VisionModelUnavailableError, get_vision_classifier
from apps.common import validate_uploaded_image
from apps.recycling.models import RecyclingRule, WasteCategory, WasteMaterial

from .models import ClassificationResult, WasteScan


def _build_recycling_guidance(category: WasteCategory, city: str, default_note: str) -> tuple[str, str, str]:
    """Retrieve matching recycling instructions and disposal advice from PostgreSQL knowledge base."""
    material = WasteMaterial.objects.filter(category=category).first()
    rules = RecyclingRule.objects.filter(category=category, is_active=True)
    if city:
        city_rules = rules.filter(city__iexact=city)
        if city_rules.exists():
            rules = city_rules

    rule = rules.order_by("rule_source_type").first()

    if material and material.sorting_instructions:
        sorting = material.sorting_instructions
    elif rule:
        sorting = rule.instructions
    else:
        sorting = f"Sort under {category.name} ({category.sorting_bin_color or 'designated stream'})."

    disposal_parts = []
    if material and material.preparation_instructions:
        disposal_parts.append(f"Preparation: {material.preparation_instructions}")
    if rule:
        disposal_parts.append(f"[{rule.get_rule_source_type_display()}] {rule.instructions}")
    if material and material.special_disposal_requirements:
        disposal_parts.append(f"Special disposal: {material.special_disposal_requirements}")
    if not disposal_parts:
        disposal_parts.append(default_note)

    env_info = (
        material.environmental_recommendations
        if material and material.environmental_recommendations
        else default_note
    )
    return sorting, " ".join(disposal_parts), env_info


def classify_and_store_scan(
    *,
    user,
    uploaded_file,
    city: Optional[str] = None,
) -> WasteScan:
    """Validate uploaded image, store WasteScan, execute real CV model, and store ClassificationResult."""
    sha256_hex, width, height = validate_uploaded_image(uploaded_file)
    resolved_city = (city or getattr(getattr(user, "profile", None), "city", "") or "").strip()

    with transaction.atomic():
        scan = WasteScan.objects.create(
            user=user,
            image=uploaded_file,
            image_sha256=sha256_hex,
            image_width=width,
            image_height=height,
            city=resolved_city,
            status=WasteScan.Status.PENDING,
        )

    classifier = get_vision_classifier()
    try:
        with scan.image.open("rb") as fh:
            pil_image = Image.open(io.BytesIO(fh.read()))
        prediction = classifier.predict(pil_image)
    except VisionModelUnavailableError as exc:
        scan.status = WasteScan.Status.FAILED
        scan.error_message = str(exc)
        scan.save(update_fields=["status", "error_message"])
        raise
    except Exception as exc:
        scan.status = WasteScan.Status.FAILED
        scan.error_message = f"Unexpected classification error: {exc}"
        scan.save(update_fields=["status", "error_message"])
        raise

    category, _ = WasteCategory.objects.get_or_create(
        slug=prediction.category_slug,
        defaults={"name": prediction.category_name},
    )
    sorting, disposal, env_info = _build_recycling_guidance(
        category=category,
        city=resolved_city,
        default_note=prediction.environmental_note,
    )

    ClassificationResult.objects.create(
        scan=scan,
        detected_object=prediction.detected_object,
        main_material=prediction.main_material,
        category=category,
        confidence_score=prediction.confidence_score,
        confidence_margin=prediction.confidence_margin,
        confidence_tier=prediction.confidence_tier,
        recyclability_status=prediction.recyclability_status,
        possible_contamination=prediction.possible_contamination,
        sorting_instructions=sorting,
        disposal_recommendations=disposal,
        environmental_information=env_info,
        uncertainty_message=prediction.uncertainty_message,
        top_candidates=prediction.top_candidates,
        diagnostics={
            "width": prediction.diagnostics.width,
            "height": prediction.diagnostics.height,
            "blur_variance": prediction.diagnostics.blur_variance,
            "mean_brightness": prediction.diagnostics.mean_brightness,
            "warnings": prediction.diagnostics.warnings,
        },
        model_name=prediction.model_name,
    )
    scan.status = WasteScan.Status.CLASSIFIED
    scan.save(update_fields=["status"])
    return scan
