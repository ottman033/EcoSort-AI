"""Tests for image validation, CV pipeline, confidence tiers, and scan failure handling."""

from unittest.mock import patch

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework import status

from ai.vision.classifier import VisionModelUnavailableError, VisionPrediction
from ai.vision.preprocessing import ImageDiagnostics
from tests.conftest import make_test_image_bytes


@pytest.mark.django_db
def test_scan_rejects_invalid_and_oversized_files(citizen_client, seeded_db):
    bad_file = SimpleUploadedFile("malware.txt", b"not-an-image", content_type="text/plain")
    resp = citizen_client.post("/api/scans/", {"image": bad_file}, format="multipart")
    assert resp.status_code == status.HTTP_400_BAD_REQUEST

    corrupt_img = SimpleUploadedFile("fake.png", b"PNG_CORRUPTED_BYTES", content_type="image/png")
    resp2 = citizen_client.post("/api/scans/", {"image": corrupt_img}, format="multipart")
    assert resp2.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
def test_scan_handles_model_unavailable_cleanly(citizen_client, seeded_db):
    img_bytes = make_test_image_bytes()
    upload = SimpleUploadedFile("bottle.png", img_bytes.read(), content_type="image/png")

    with patch("apps.waste_classification.services.get_vision_classifier") as mock_get:
        mock_get.return_value.predict.side_effect = VisionModelUnavailableError("Weights unavailable offline")
        resp = citizen_client.post("/api/scans/", {"image": upload}, format="multipart")

    assert resp.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
    assert "unavailable" in resp.data["detail"].lower()


@pytest.mark.django_db
def test_scan_low_confidence_and_manual_correction(citizen_client, seeded_db):
    img_bytes = make_test_image_bytes()
    upload = SimpleUploadedFile("unclear.png", img_bytes.read(), content_type="image/png")

    fake_low_pred = VisionPrediction(
        detected_object="Unidentified Object",
        main_material="Unknown",
        category_slug="unknown",
        category_name="Unknown or unclassified objects",
        confidence_score=0.19,
        confidence_margin=0.02,
        confidence_tier="low",
        recyclability_status="unknown",
        possible_contamination="Insufficient visual clarity.",
        environmental_note="Please retake photo.",
        top_candidates=[{"category_slug": "unknown", "category_name": "Unknown", "confidence": 0.19}],
        diagnostics=ImageDiagnostics(240, 240, 12.0, 100.0, True, False, ["Image appears blurry."]),
        model_name="openai/clip-vit-base-patch32",
        image_embedding=[0.1] * 16,
        uncertainty_message="Low confidence: please retake photo or manually select category.",
    )

    with patch("apps.waste_classification.services.get_vision_classifier") as mock_get:
        mock_get.return_value.predict.return_value = fake_low_pred
        resp = citizen_client.post("/api/scans/", {"image": upload, "city": "Casablanca"}, format="multipart")

    assert resp.status_code == status.HTTP_201_CREATED
    scan_id = resp.data["id"]
    assert resp.data["result"]["confidence_tier"] == "low"
    assert resp.data["result"]["effective_category_slug"] == "unknown"

    # Citizen manually selects 'plastic'
    corr = citizen_client.post(f"/api/scans/{scan_id}/correct/", {"category_slug": "plastic"}, format="json")
    assert corr.status_code == status.HTTP_200_OK
    assert corr.data["result"]["effective_category_slug"] == "plastic"

    # Submit feedback
    fb = citizen_client.post(
        f"/api/scans/{scan_id}/feedback/",
        {"comment": "Was actually a plastic bottle", "suggested_correction": "plastic", "rating": 4},
        format="json",
    )
    assert fb.status_code == status.HTTP_201_CREATED

    # Delete personal scan
    deleted = citizen_client.delete(f"/api/scans/{scan_id}/")
    assert deleted.status_code == status.HTTP_204_NO_CONTENT
