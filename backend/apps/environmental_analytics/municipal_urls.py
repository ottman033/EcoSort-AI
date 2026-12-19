"""URL routes for municipal operations dashboard endpoints."""

from django.urls import path

from .exporters import MunicipalExportView
from .views import (
    MunicipalActivityView,
    MunicipalDismissInsightView,
    MunicipalHotspotsView,
    MunicipalOverviewView,
    MunicipalReportsView,
)

urlpatterns = [
    path("overview/", MunicipalOverviewView.as_view(), name="municipal-overview"),
    path("hotspots/", MunicipalHotspotsView.as_view(), name="municipal-hotspots"),
    path("reports/", MunicipalReportsView.as_view(), name="municipal-reports"),
    path("activity/", MunicipalActivityView.as_view(), name="municipal-activity"),
    path("insights/dismiss/", MunicipalDismissInsightView.as_view(), name="municipal-dismiss-insight"),
    path("export/", MunicipalExportView.as_view(), name="municipal-export"),
]
