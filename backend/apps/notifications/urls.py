"""URL routes for feedback moderation and user notifications."""

from django.urls import path

from .views import (
    FeedbackListCreateView,
    FeedbackModerateView,
    NotificationListView,
    NotificationMarkReadView,
)

urlpatterns = [
    path("feedback/", FeedbackListCreateView.as_view(), name="feedback-list-create"),
    path("feedback/<int:pk>/moderate/", FeedbackModerateView.as_view(), name="feedback-moderate"),
    path("notifications/", NotificationListView.as_view(), name="notifications-list"),
    path("notifications/read-all/", NotificationMarkReadView.as_view(), name="notifications-read-all"),
    path("notifications/<int:pk>/read/", NotificationMarkReadView.as_view(), name="notifications-read-one"),
]
