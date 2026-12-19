"""URL routes for analytics endpoints."""

from django.urls import path

from .views import AnalyticsActivityView, AnalyticsCategoriesView, AnalyticsOverviewView

urlpatterns = [
    path("overview/", AnalyticsOverviewView.as_view(), name="analytics-overview"),
    path("categories/", AnalyticsCategoriesView.as_view(), name="analytics-categories"),
    path("activity/", AnalyticsActivityView.as_view(), name="analytics-activity"),
]
