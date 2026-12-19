"""Security, upload validation, moderation, and Scikit-learn calibration tests."""

import numpy as np
import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework import status

from ai.models import EmbeddingLinearProbe, compute_ece_and_brier
from scripts.verify_security import run_security_audit
from tests.conftest import make_test_image_bytes


@pytest.mark.django_db
def test_security_audit_and_restricted_user_enforcement(citizen_user, citizen_client, admin_client, seeded_db):
    audit = run_security_audit()
    assert audit["all_passed"] is True

    # Restrict citizen via admin API
    res = admin_client.patch(
        f"/api/auth/admin/users/{citizen_user.profile.id}/",
        {"is_restricted": True, "restriction_reason": "Spam reports"},
        format="json",
    )
    assert res.status_code == status.HTTP_200_OK

    # Restricted user cannot submit feedback or reports, but can still read
    blocked = citizen_client.post(
        "/api/feedback/",
        {"target_type": "general", "comment": "Blocked write"},
        format="json",
    )
    assert blocked.status_code == status.HTTP_403_FORBIDDEN

    allowed_read = citizen_client.get("/api/recycling/categories/")
    assert allowed_read.status_code == status.HTTP_200_OK


@pytest.mark.django_db
def test_feedback_moderation_and_oversized_upload_rejection(citizen_client, admin_client, settings, seeded_db):
    fb = citizen_client.post(
        "/api/feedback/",
        {"target_type": "rule", "feedback_type": "correction", "comment": "Clarify glass caps", "rating": 5},
        format="json",
    )
    assert fb.status_code == status.HTTP_201_CREATED
    fb_id = fb.data["id"]

    # Citizen cannot moderate feedback
    forbid = citizen_client.post(f"/api/feedback/{fb_id}/moderate/", {"moderation_status": "validated"}, format="json")
    assert forbid.status_code == status.HTTP_403_FORBIDDEN

    # Admin moderates feedback
    mod = admin_client.post(
        f"/api/feedback/{fb_id}/moderate/",
        {"moderation_status": "validated", "moderation_note": "Verified with guide"},
        format="json",
    )
    assert mod.status_code == status.HTTP_200_OK
    assert mod.data["moderation_status"] == "validated"

    # Oversized upload rejected cleanly
    settings.MAX_IMAGE_UPLOAD_BYTES = 100
    img = SimpleUploadedFile("large.png", make_test_image_bytes().read(), content_type="image/png")
    oversized = citizen_client.post("/api/scans/", {"image": img}, format="multipart")
    assert oversized.status_code == status.HTTP_400_BAD_REQUEST


def test_sklearn_probe_and_calibration_metrics():
    rng = np.random.default_rng(42)
    x_plastic = rng.normal(loc=1.0, scale=0.2, size=(6, 16))
    x_glass = rng.normal(loc=-1.0, scale=0.2, size=(6, 16))
    X = np.vstack([x_plastic, x_glass])
    y = ["plastic"] * 6 + ["glass"] * 6

    probe = EmbeddingLinearProbe()
    summary = probe.fit(X, y)
    assert summary["train_accuracy"] == 1.0
    label, prob = probe.predict_proba_top(x_plastic[0])
    assert label == "plastic"
    assert prob > 0.7

    cal = compute_ece_and_brier([0.9, 0.8, 0.2, 0.1], [1, 1, 0, 0])
    assert cal.sample_count == 4
    assert cal.brier_score < 0.05
