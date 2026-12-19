"""API views for environmental analytics and municipal operations dashboard."""

from __future__ import annotations

from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common import IsEnvironmentalAdmin, is_env_admin
from apps.reports.models import WasteProblemReport
from apps.reports.serializers import WasteProblemReportSerializer
from apps.reports.services import aggregate_hotspots

from .models import AdminInsightDismissal
from .services import (
    compute_activity_timeseries,
    compute_analytics_overview,
    compute_category_distribution,
    compute_municipal_overview,
)


class AnalyticsOverviewView(APIView):
    """Return personal or platform-wide metrics computed via Pandas/NumPy."""

    def get(self, request):
        scope = request.query_params.get("scope", "personal")
        user_filter = None if (scope == "platform" and is_env_admin(request.user)) else request.user
        return Response(compute_analytics_overview(user=user_filter))


class AnalyticsCategoriesView(APIView):
    """Return waste category and material distribution."""

    def get(self, request):
        scope = request.query_params.get("scope", "personal")
        user_filter = None if (scope == "platform" and is_env_admin(request.user)) else request.user
        return Response(compute_category_distribution(user=user_filter))


class AnalyticsActivityView(APIView):
    """Return daily and monthly activity series."""

    def get(self, request):
        scope = request.query_params.get("scope", "personal")
        user_filter = None if (scope == "platform" and is_env_admin(request.user)) else request.user
        days = int(request.query_params.get("days", 30))
        return Response(compute_activity_timeseries(days=max(7, min(days, 90)), user=user_filter))


class MunicipalOverviewView(APIView):
    """Administrator-only municipal operations overview based on actual records."""

    permission_classes = [IsEnvironmentalAdmin]

    def get(self, request):
        city = request.query_params.get("city")
        return Response(compute_municipal_overview(admin_user=request.user, city=city))


class MunicipalHotspotsView(APIView):
    """Administrator-only hotspot list aggregated from actual reports."""

    permission_classes = [IsEnvironmentalAdmin]

    def get(self, request):
        city = request.query_params.get("city")
        return Response({"hotspots": aggregate_hotspots(city=city)})


class MunicipalReportsView(APIView):
    """Administrator filterable reports table."""

    permission_classes = [IsEnvironmentalAdmin]

    def get(self, request):
        qs = WasteProblemReport.objects.select_related("reporter", "assigned_admin").all()
        for param, field in [("city", "city__icontains"), ("status", "status"), ("report_type", "report_type")]:
            val = request.query_params.get(param)
            if val:
                qs = qs.filter(**{field: val})
        return Response(WasteProblemReportSerializer(qs[:100], many=True, context={"request": request}).data)


class MunicipalActivityView(APIView):
    """Administrator platform-wide activity time series."""

    permission_classes = [IsEnvironmentalAdmin]

    def get(self, request):
        return Response(compute_activity_timeseries(days=30, user=None))


class MunicipalDismissInsightView(APIView):
    """Dismiss an operational insight for the current administrator."""

    permission_classes = [IsEnvironmentalAdmin]

    def post(self, request):
        insight_key = (request.data.get("insight_key") or "").strip()
        if not insight_key:
            return Response({"detail": "insight_key is required."}, status=status.HTTP_400_BAD_REQUEST)
        reason = (request.data.get("reason") or "").strip()
        AdminInsightDismissal.objects.get_or_create(
            admin_user=request.user,
            insight_key=insight_key,
            defaults={"reason": reason},
        )
        return Response({"dismissed": True, "insight_key": insight_key})
