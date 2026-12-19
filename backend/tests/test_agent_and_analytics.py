"""Tests for the LangGraph autonomous AI agent, Pandas analytics, municipal ops, and challenges."""

import pytest
from rest_framework import status


@pytest.mark.django_db
def test_agent_multi_step_scenarios(citizen_client, seeded_db):
    # Scenario A: Plastic bottle rules
    resp_a = citizen_client.post(
        "/api/assistant/chat/",
        {"message": "Can I recycle this plastic bottle in Casablanca?"},
        format="json",
    )
    assert resp_a.status_code == status.HTTP_201_CREATED
    assert "retrieve_recycling_rules" in resp_a.data["tools_called"]
    assert "Plastic" in resp_a.data["agent_response"]

    # Scenario B: Where to recycle old batteries
    resp_b = citizen_client.post(
        "/api/assistant/chat/",
        {"message": "Where can I recycle my old batteries in Casablanca?"},
        format="json",
    )
    assert resp_b.status_code == status.HTTP_201_CREATED
    assert "find_recycling_centers" in resp_b.data["tools_called"]
    assert "DEMO DATA" in resp_b.data["agent_response"]

    # Scenario C & D: Reduce plastic + analyze progress
    resp_cd = citizen_client.post(
        "/api/assistant/chat/",
        {"message": "Analyze my environmental progress and suggest a challenge to reduce plastic"},
        format="json",
    )
    assert resp_cd.status_code == status.HTTP_201_CREATED
    assert "analyze_user_history" in resp_cd.data["tools_called"]
    assert "generate_recommendations" in resp_cd.data["tools_called"]
    assert "create_eco_challenge" in resp_cd.data["tools_called"]

    # History saved
    hist = citizen_client.get("/api/assistant/history/")
    assert hist.status_code == status.HTTP_200_OK
    assert hist.data["count"] == 3


@pytest.mark.django_db
def test_analytics_municipal_dashboard_and_challenges(citizen_client, admin_client, seeded_db):
    # Personal analytics even with empty scans
    ov = citizen_client.get("/api/analytics/overview/")
    assert ov.status_code == status.HTTP_200_OK
    assert ov.data["total_scans"] == 0
    assert "No CO2 or environmental-impact" in ov.data["data_note"]

    act = citizen_client.get("/api/analytics/activity/")
    assert act.status_code == status.HTTP_200_OK
    assert len(act.data["daily"]) > 0

    # Citizen blocked from municipal admin dashboard
    forbid = citizen_client.get("/api/municipal/overview/")
    assert forbid.status_code == status.HTTP_403_FORBIDDEN

    muni = admin_client.get("/api/municipal/overview/")
    assert muni.status_code == status.HTTP_200_OK
    assert "reports" in muni.data and "pickups" in muni.data

    # Scan-verified challenge rejects manual self-report without scans
    ch_list = citizen_client.get("/api/challenges/")
    assert ch_list.status_code == status.HTTP_200_OK
    scan_ch = next(c for c in ch_list.data["challenges"] if c["verification_mode"] == "scan_verified")
    self_ch = next(c for c in ch_list.data["challenges"] if c["verification_mode"] == "self_reported")

    citizen_client.post(f"/api/challenges/{scan_ch['id']}/join/", {}, format="json")
    blocked_prog = citizen_client.post(f"/api/challenges/{scan_ch['id']}/progress/", {"increment": 1}, format="json")
    assert blocked_prog.status_code == status.HTTP_400_BAD_REQUEST

    # Self-reported challenge completes and awards points
    citizen_client.post(f"/api/challenges/{self_ch['id']}/join/", {}, format="json")
    done_prog = citizen_client.post(f"/api/challenges/{self_ch['id']}/progress/", {"increment": 1}, format="json")
    assert done_prog.status_code == status.HTTP_200_OK
    assert done_prog.data["newly_completed"] is True
    assert done_prog.data["my_points"] == self_ch["points"]

    # Swagger schema & OpenAPI docs reachable
    schema = citizen_client.get("/api/schema/")
    assert schema.status_code == status.HTTP_200_OK
