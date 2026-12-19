"""URL routes for eco challenges."""

from django.urls import path

from .views import (
    ChallengeDetailAdminView,
    ChallengeJoinView,
    ChallengeListCreateView,
    ChallengeProgressView,
)

urlpatterns = [
    path("", ChallengeListCreateView.as_view(), name="challenges-list"),
    path("<int:pk>/", ChallengeDetailAdminView.as_view(), name="challenges-detail"),
    path("<int:pk>/join/", ChallengeJoinView.as_view(), name="challenges-join"),
    path("<int:pk>/progress/", ChallengeProgressView.as_view(), name="challenges-progress"),
]
