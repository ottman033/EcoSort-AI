"""Pandas CSV/JSON operational report exporters for authorized administrators."""

from __future__ import annotations

from typing import Optional

import pandas as pd
from django.http import HttpResponse
from rest_framework.views import APIView

from apps.common import IsEnvironmentalAdmin
from apps.pickups.models import PickupRequest
from apps.reports.models import WasteProblemReport


def build_reports_dataframe(city: Optional[str] = None) -> pd.DataFrame:
    """Build a Pandas DataFrame of waste problem reports for export."""
    qs = WasteProblemReport.objects.select_related("reporter", "assigned_admin").all()
    if city:
        qs = qs.filter(city__icontains=city)

    rows = [
        {
            "id": r.id,
            "title": r.title,
            "report_type": r.report_type,
            "status": r.status,
            "urgency": r.urgency,
            "priority_score": r.priority_score,
            "city": r.city,
            "area_name": r.area_name,
            "reporter": r.reporter.username,
            "assigned_admin": r.assigned_admin.username if r.assigned_admin else "",
            "is_demo_data": r.is_demo_data,
            "created_at": r.created_at.isoformat(),
            "resolved_at": r.resolved_at.isoformat() if r.resolved_at else "",
        }
        for r in qs
    ]
    return pd.DataFrame(rows)


def build_pickups_dataframe(city: Optional[str] = None) -> pd.DataFrame:
    """Build a Pandas DataFrame of pickup requests for export."""
    qs = PickupRequest.objects.select_related("user", "category", "assigned_admin").all()
    if city:
        qs = qs.filter(city__icontains=city)

    rows = [
        {
            "id": p.id,
            "category": p.category.name,
            "request_type": p.request_type,
            "quantity": float(p.quantity),
            "unit": p.unit,
            "status": p.status,
            "city": p.city,
            "requester": p.user.username,
            "assigned_admin": p.assigned_admin.username if p.assigned_admin else "",
            "is_demo_data": p.is_demo_data,
            "created_at": p.created_at.isoformat(),
            "completed_at": p.completed_at.isoformat() if p.completed_at else "",
        }
        for p in qs
    ]
    return pd.DataFrame(rows)


class MunicipalExportView(APIView):
    """Export operational reports or pickups as CSV using Pandas (admin only)."""

    permission_classes = [IsEnvironmentalAdmin]

    def get(self, request):
        dataset = request.query_params.get("dataset", "reports")
        city = request.query_params.get("city")
        df = build_pickups_dataframe(city=city) if dataset == "pickups" else build_reports_dataframe(city=city)

        csv_body = df.to_csv(index=False)
        response = HttpResponse(csv_body, content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = f'attachment; filename="ecosort_{dataset}.csv"'
        return response
