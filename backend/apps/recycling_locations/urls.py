"""URL routes for recycling center locator."""

from django.urls import path

from .views import RecyclingCenterDetailView, RecyclingCenterListView, RecyclingCenterSearchView

urlpatterns = [
    path("", RecyclingCenterListView.as_view(), name="centers-list"),
    path("search/", RecyclingCenterSearchView.as_view(), name="centers-search"),
    path("<int:pk>/", RecyclingCenterDetailView.as_view(), name="centers-detail"),
]
