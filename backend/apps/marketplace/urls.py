"""URL routes for recyclable material offers marketplace."""

from django.urls import path

from .views import MaterialOfferDetailView, MaterialOfferListCreateView, OfferInterestView

urlpatterns = [
    path("", MaterialOfferListCreateView.as_view(), name="offers-list-create"),
    path("<int:pk>/", MaterialOfferDetailView.as_view(), name="offers-detail"),
    path("<int:pk>/interest/", OfferInterestView.as_view(), name="offers-interest"),
]
