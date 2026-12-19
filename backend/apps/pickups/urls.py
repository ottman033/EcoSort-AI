"""URL routes for pickup requests."""

from django.urls import path

from .views import (
    PickupCancelView,
    PickupRequestDetailView,
    PickupRequestListCreateView,
    PickupStatusUpdateView,
)

urlpatterns = [
    path("", PickupRequestListCreateView.as_view(), name="pickups-list-create"),
    path("<int:pk>/", PickupRequestDetailView.as_view(), name="pickups-detail"),
    path("<int:pk>/status/", PickupStatusUpdateView.as_view(), name="pickups-status"),
    path("<int:pk>/cancel/", PickupCancelView.as_view(), name="pickups-cancel"),
]
