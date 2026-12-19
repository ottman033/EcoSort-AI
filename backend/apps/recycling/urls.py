"""URL routes for recycling knowledge base."""

from django.urls import path

from .views import (
    RecyclingRuleDetailView,
    RecyclingRuleListView,
    WasteCategoryDetailView,
    WasteCategoryListView,
    WasteMaterialDetailView,
    WasteMaterialListView,
)

urlpatterns = [
    path("categories/", WasteCategoryListView.as_view(), name="recycling-categories"),
    path("categories/<int:pk>/", WasteCategoryDetailView.as_view(), name="recycling-category-detail"),
    path("materials/", WasteMaterialListView.as_view(), name="recycling-materials"),
    path("materials/<int:pk>/", WasteMaterialDetailView.as_view(), name="recycling-material-detail"),
    path("rules/", RecyclingRuleListView.as_view(), name="recycling-rules"),
    path("rules/<int:pk>/", RecyclingRuleDetailView.as_view(), name="recycling-rule-detail"),
]
