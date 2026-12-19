"""Extended tests for UI schema, Pandas CSV export, LLM adapters, visual similarity, and full E2E workflow."""

from unittest.mock import patch

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework import status

from ai.agents.llm_adapter import DeterministicLocalAdapter, OpenAICompatibleAdapter, get_llm_adapter
from ai.vision.classifier import VisionPrediction
from ai.vision.dataset_loader import summarize_dataset_directory
from ai.vision.preprocessing import ImageDiagnostics
from apps.reports.similarity import compute_hsv_histogram, histogram_bhattacharyya_similarity
from tests.conftest import make_test_image_bytes


@pytest.mark.django_db
def test_ui_schema_and_municipal_csv_export(citizen_client, admin_client, seeded_db):
    schema = citizen_client.get("/api/ui-schema/")
    assert schema.status_code == status.HTTP_200_OK
    assert len(schema.data["categories"]) == 12
    assert "pickup" in schema.data["forms"]
    assert "report" in schema.data["forms"]

    # Citizen cannot export municipal CSV
    forbid = citizen_client.get("/api/municipal/export/?dataset=reports")
    assert forbid.status_code == status.HTTP_403_FORBIDDEN

    # Admin exports reports and pickups CSV via Pandas
    rep_csv = admin_client.get("/api/municipal/export/?dataset=reports")
    assert rep_csv.status_code == status.HTTP_200_OK
    assert "text/csv" in rep_csv["Content-Type"]
    assert b"report_type" in rep_csv.content

    pick_csv = admin_client.get("/api/municipal/export/?dataset=pickups")
    assert pick_csv.status_code == status.HTTP_200_OK
    assert b"request_type" in pick_csv.content


@pytest.mark.django_db
def test_llm_adapter_dataset_loader_and_similarity(tmp_path):
    assert isinstance(get_llm_adapter("none"), DeterministicLocalAdapter)
    oa = OpenAICompatibleAdapter(api_key="")
    assert oa.polish_response("hi", "grounded facts", {}) == "grounded facts"

    # Dataset loader summary
    plastic_dir = tmp_path / "plastic"
    plastic_dir.mkdir()
    img_path = plastic_dir / "sample.png"
    img_path.write_bytes(make_test_image_bytes().read())
    summary = summarize_dataset_directory(tmp_path)
    assert summary["ok"] is True
    assert summary["total_images"] == 1

    # OpenCV HSV similarity
    h1 = compute_hsv_histogram(img_path)
    assert len(h1) > 0
    assert histogram_bhattacharyya_similarity(h1, h1) == 1.0


@pytest.mark.django_db
def test_end_to_end_identify_action_track_improve(citizen_client, admin_client, seeded_db):
    # 1. IDENTIFY: Citizen uploads an image -> classified as plastic
    img = SimpleUploadedFile("pet.png", make_test_image_bytes().read(), content_type="image/png")
    fake_pred = VisionPrediction(
        detected_object="Plastic PET Bottle",
        main_material="PET Plastic (#1)",
        category_slug="plastic",
        category_name="Plastic",
        confidence_score=0.82,
        confidence_margin=0.45,
        confidence_tier="high",
        recyclability_status="recyclable",
        possible_contamination="Liquid residue.",
        environmental_note="Empty and flatten.",
        top_candidates=[{"category_slug": "plastic", "category_name": "Plastic", "confidence": 0.82}],
        diagnostics=ImageDiagnostics(240, 240, 120.0, 130.0, False, False, []),
        model_name="openai/clip-vit-base-patch32",
        image_embedding=[0.2] * 16,
        uncertainty_message="High visual confidence.",
    )
    with patch("apps.waste_classification.services.get_vision_classifier") as mock_clf:
        mock_clf.return_value.predict.return_value = fake_pred
        scan_resp = citizen_client.post("/api/scans/", {"image": img, "city": "Casablanca"}, format="multipart")
    assert scan_resp.status_code == status.HTTP_201_CREATED
    scan_id = scan_resp.data["id"]
    cat_id = scan_resp.data["result"]["category"]

    # 2. TAKE ACTION: Citizen creates pickup request from scan & asks AI agent
    pickup_resp = citizen_client.post(
        "/api/pickups/",
        {
            "source_scan": scan_id,
            "category": cat_id,
            "request_type": "recyclable_pickup",
            "quantity": "4",
            "unit": "kg",
            "city": "Casablanca",
            "pickup_address": "15 Blvd Eco, Maarif",
        },
        format="json",
    )
    assert pickup_resp.status_code == status.HTTP_201_CREATED
    pickup_id = pickup_resp.data["id"]

    agent_resp = citizen_client.post(
        "/api/assistant/chat/",
        {"message": "Can I recycle this item?", "scan_id": scan_id},
        format="json",
    )
    assert agent_resp.status_code == status.HTTP_201_CREATED
    assert "classify_waste" in agent_resp.data["tools_called"]

    # 3. TRACK: Admin transitions pickup to scheduled -> completed; citizen sees notification
    admin_client.post(
        f"/api/pickups/{pickup_id}/status/",
        {"status": "scheduled", "scheduled_for": "2026-12-20T09:00:00Z"},
        format="json",
    )
    admin_client.post(
        f"/api/pickups/{pickup_id}/status/",
        {"status": "completed", "outcome_note": "Picked up cleanly"},
        format="json",
    )
    notifs = citizen_client.get("/api/notifications/")
    assert notifs.status_code == status.HTTP_200_OK
    assert notifs.data["count"] >= 2

    # 4. IMPROVE: Analytics and Municipal Dashboard reflect actual stored records
    ov = citizen_client.get("/api/analytics/overview/")
    assert ov.data["total_scans"] == 1
    assert ov.data["pickup_requests"]["completed"] == 1

    muni = admin_client.get("/api/municipal/overview/")
    assert muni.status_code == status.HTTP_200_OK
    assert muni.data["pickups"]["completed"] >= 1
