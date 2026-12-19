"""URL routes for waste classification scans."""

from django.urls import path

from .views import (
    WasteScanCorrectCategoryView,
    WasteScanDetailView,
    WasteScanFeedbackView,
    WasteScanListCreateView,
)

urlpatterns = [
    path("", WasteScanListCreateView.as_view(), name="scans-list-create"),
    path("<int:pk>/", WasteScanDetailView.as_view(), name="scans-detail"),
    path("<int:pk>/correct/", WasteScanCorrectCategoryView.as_view(), name="scans-correct"),
    path("<int:pk>/feedback/", WasteScanFeedbackView.as_view(), name="scans-feedback"),
]
