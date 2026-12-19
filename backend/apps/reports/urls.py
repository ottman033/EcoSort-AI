"""URL routes for waste problem reports."""

from django.urls import path

from .views import (
    ReportAssignView,
    ReportMapHotspotsView,
    ReportStatusUpdateView,
    WasteProblemReportDetailView,
    WasteProblemReportListCreateView,
)

urlpatterns = [
    path("", WasteProblemReportListCreateView.as_view(), name="reports-list-create"),
    path("map/", ReportMapHotspotsView.as_view(), name="reports-map"),
    path("<int:pk>/", WasteProblemReportDetailView.as_view(), name="reports-detail"),
    path("<int:pk>/assign/", ReportAssignView.as_view(), name="reports-assign"),
    path("<int:pk>/status/", ReportStatusUpdateView.as_view(), name="reports-status"),
]
