"""Tests for pickup requests state machine, waste problem reports, and marketplace."""

import pytest
from rest_framework import status

from apps.recycling.models import WasteCategory


@pytest.mark.django_db
def test_pickup_workflow_permissions_and_invalid_transitions(citizen_client, admin_client, seeded_db):
    plastic = WasteCategory.objects.get(slug="plastic")
    created = citizen_client.post(
        "/api/pickups/",
        {
            "category": plastic.id,
            "request_type": "recyclable_pickup",
            "quantity": "5.5",
            "unit": "kg",
            "city": "Casablanca",
            "pickup_address": "12 Rue Test, Maarif",
            "preferred_window": "Morning",
        },
        format="json",
    )
    assert created.status_code == status.HTTP_201_CREATED
    pid = created.data["id"]
    assert created.data["status"] == "submitted"
    assert len(created.data["status_history"]) == 1

    # Citizen cannot perform admin status transitions
    forbid = citizen_client.post(f"/api/pickups/{pid}/status/", {"status": "scheduled"}, format="json")
    assert forbid.status_code == status.HTTP_403_FORBIDDEN

    # Admin cannot schedule without scheduled_for timestamp
    missing_dt = admin_client.post(f"/api/pickups/{pid}/status/", {"status": "scheduled"}, format="json")
    assert missing_dt.status_code == status.HTTP_400_BAD_REQUEST

    # Admin transitions submitted -> under_review -> scheduled -> completed
    r1 = admin_client.post(f"/api/pickups/{pid}/status/", {"status": "under_review", "note": "Reviewing"}, format="json")
    assert r1.status_code == status.HTTP_200_OK
    r2 = admin_client.post(
        f"/api/pickups/{pid}/status/",
        {"status": "scheduled", "scheduled_for": "2026-12-15T10:00:00Z"},
        format="json",
    )
    assert r2.status_code == status.HTTP_200_OK
    r3 = admin_client.post(
        f"/api/pickups/{pid}/status/",
        {"status": "completed", "outcome_note": "Collected"},
        format="json",
    )
    assert r3.status_code == status.HTTP_200_OK
    assert r3.data["status"] == "completed"
    assert len(r3.data["status_history"]) == 4

    # Terminal state cannot be cancelled by citizen
    cant_cancel = citizen_client.post(f"/api/pickups/{pid}/cancel/", {}, format="json")
    assert cant_cancel.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
def test_waste_report_privacy_priority_duplicate_and_resolution(citizen_client, admin_client, seeded_db):
    r1 = citizen_client.post(
        "/api/reports/",
        {
            "report_type": "illegal_dumping",
            "title": "Dumped construction sacks",
            "description": "Near corner",
            "city": "Rabat",
            "area_name": "Agdal",
            "location_description": "Exact House #42",
            "location_consent": True,
            "latitude": 33.9984,
            "longitude": -6.8492,
            "urgency": "high",
        },
        format="json",
    )
    assert r1.status_code == status.HTTP_201_CREATED
    assert r1.data["priority_score"] > 0
    assert "factors" in r1.data["priority_explanation"]
    assert r1.data["privacy_obfuscated_lat"] == 34.0

    # Nearby same-type report triggers duplicate suggestion
    r2 = citizen_client.post(
        "/api/reports/",
        {
            "report_type": "illegal_dumping",
            "title": "Same pile of sacks",
            "description": "Still there",
            "city": "Rabat",
            "area_name": "Agdal",
            "location_consent": True,
            "latitude": 33.9985,
            "longitude": -6.8493,
            "urgency": "medium",
        },
        format="json",
    )
    assert r2.status_code == status.HTTP_201_CREATED
    assert r2.data["suspected_duplicate_of"] == r1.data["id"]

    # Public map view exposes only obfuscated coordinates
    map_res = citizen_client.get("/api/reports/map/?city=Rabat")
    assert map_res.status_code == status.HTTP_200_OK
    assert len(map_res.data["hotspots"]) >= 1

    # Admin assigns and resolves r1
    assigned = admin_client.post(f"/api/reports/{r1.data['id']}/assign/", {}, format="json")
    assert assigned.status_code == status.HTTP_200_OK
    assert assigned.data["status"] == "assigned"

    resolved = admin_client.post(
        f"/api/reports/{r1.data['id']}/status/",
        {"status": "resolved", "resolution_notes": "Area cleared"},
        format="json",
    )
    assert resolved.status_code == status.HTTP_200_OK
    assert resolved.data["status"] == "resolved"


@pytest.mark.django_db
def test_marketplace_manual_browsing_interest_and_withdrawal(citizen_client, admin_client, seeded_db):
    cardboard = WasteCategory.objects.get(slug="cardboard")
    offer = citizen_client.post(
        "/api/material-offers/",
        {
            "category": cardboard.id,
            "title": "Clean Boxes",
            "quantity": "10",
            "unit": "kg",
            "city": "Casablanca",
            "transfer_mode": "pickup",
        },
        format="json",
    )
    assert offer.status_code == status.HTTP_201_CREATED
    oid = offer.data["id"]

    # Another user expresses interest manually
    interest = admin_client.post(
        f"/api/material-offers/{oid}/interest/",
        {"message": "Can collect on Saturday", "contact_preference": "email"},
        format="json",
    )
    assert interest.status_code == status.HTTP_201_CREATED

    # Owner withdraws offer
    withdrawn = citizen_client.patch(f"/api/material-offers/{oid}/", {"status": "withdrawn"}, format="json")
    assert withdrawn.status_code == status.HTTP_200_OK
    assert withdrawn.data["status"] == "withdrawn"
