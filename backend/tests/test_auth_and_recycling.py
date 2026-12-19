"""Tests for authentication, RBAC permissions, recycling knowledge, and center search."""

import pytest
from rest_framework import status


@pytest.mark.django_db
def test_register_login_profile_and_invalid_credentials(api_client, seeded_db):
    # Registration
    resp = api_client.post(
        "/api/auth/register/",
        {
            "username": "new_citizen",
            "email": "new_citizen@ecosort.local",
            "password": "ValidPassword2026!",
            "city": "Rabat",
        },
        format="json",
    )
    assert resp.status_code == status.HTTP_201_CREATED
    token = resp.data["token"]
    assert resp.data["user"]["role"] == "citizen"

    # Invalid login
    bad_login = api_client.post(
        "/api/auth/login/",
        {"username": "new_citizen", "password": "WrongPassword"},
        format="json",
    )
    assert bad_login.status_code == status.HTTP_400_BAD_REQUEST

    # Authenticated profile fetch & patch
    api_client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
    prof = api_client.get("/api/auth/profile/")
    assert prof.status_code == status.HTTP_200_OK
    assert prof.data["city"] == "Rabat"

    upd = api_client.patch("/api/auth/profile/", {"neighborhood": "Hassan"}, format="json")
    assert upd.status_code == status.HTTP_200_OK
    assert upd.data["neighborhood"] == "Hassan"


@pytest.mark.django_db
def test_recycling_categories_rules_and_admin_permission_boundary(citizen_client, admin_client, seeded_db):
    cats = citizen_client.get("/api/recycling/categories/")
    assert cats.status_code == status.HTTP_200_OK
    assert len(cats.data) == 12

    rules = citizen_client.get("/api/recycling/rules/?category=plastic&city=Casablanca")
    assert rules.status_code == status.HTTP_200_OK
    assert rules.data["count"] >= 1

    # Citizen cannot create official recycling rule
    forbid = citizen_client.post(
        "/api/recycling/rules/",
        {"category": cats.data[0]["id"], "title": "Unauthorized", "instructions": "Test"},
        format="json",
    )
    assert forbid.status_code == status.HTTP_403_FORBIDDEN

    # Environmental admin can create a rule
    ok = admin_client.post(
        "/api/recycling/rules/",
        {
            "category": cats.data[0]["id"],
            "title": "Admin Rule",
            "city": "Rabat",
            "rule_source_type": "official_local",
            "instructions": "Verified test instruction",
        },
        format="json",
    )
    assert ok.status_code == status.HTTP_201_CREATED


@pytest.mark.django_db
def test_recycling_center_search_filters_and_demo_labeling(citizen_client, seeded_db):
    res = citizen_client.get("/api/centers/search/?city=Casablanca&material=batteries")
    assert res.status_code == status.HTTP_200_OK
    assert res.data["count"] >= 1
    assert res.data["results"][0]["is_demo_data"] is True
    assert res.data["results"][0]["verification_status"] == "demo"

    # Verified-only filter excludes demo centers
    verified = citizen_client.get("/api/centers/search/?city=Casablanca&verified_only=true")
    assert verified.status_code == status.HTTP_200_OK
    assert verified.data["count"] == 0
