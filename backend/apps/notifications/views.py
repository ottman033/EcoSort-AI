"""Serializers and views for feedback, moderation, and notifications."""

from __future__ import annotations

from django.utils import timezone
from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common import IsEnvironmentalAdmin, IsNotRestricted, is_env_admin

from .models import UserFeedback, UserNotification


class UserFeedbackSerializer(serializers.ModelSerializer):
    """Serialize feedback entries and moderation status."""

    username = serializers.CharField(source="user.username", read_only=True)
    reviewed_by_username = serializers.CharField(source="reviewed_by.username", read_only=True, default=None)

    class Meta:
        model = UserFeedback
        fields = [
            "id",
            "username",
            "target_type",
            "target_id",
            "feedback_type",
            "rating",
            "comment",
            "suggested_correction",
            "moderation_status",
            "reviewed_by_username",
            "moderation_note",
            "reviewed_at",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "username",
            "moderation_status",
            "reviewed_by_username",
            "moderation_note",
            "reviewed_at",
            "created_at",
        ]

    def validate_rating(self, value):
        if value is not None and (value < 1 or value > 5):
            raise serializers.ValidationError("Rating must be between 1 and 5.")
        return value


class UserNotificationSerializer(serializers.ModelSerializer):
    """Serialize user notifications."""

    class Meta:
        model = UserNotification
        fields = ["id", "title", "message", "category", "reference_id", "is_read", "created_at"]


class FeedbackListCreateView(generics.ListCreateAPIView):
    """Submit feedback or list own feedback (admins view full moderation queue)."""

    serializer_class = UserFeedbackSerializer
    permission_classes = [permissions.IsAuthenticated, IsNotRestricted]

    def get_queryset(self):
        qs = UserFeedback.objects.select_related("user", "reviewed_by")
        if not is_env_admin(self.request.user):
            qs = qs.filter(user=self.request.user)
        status_f = self.request.query_params.get("moderation_status")
        target_f = self.request.query_params.get("target_type")
        if status_f:
            qs = qs.filter(moderation_status=status_f)
        if target_f:
            qs = qs.filter(target_type=target_f)
        return qs

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class FeedbackModerateView(APIView):
    """Administrator moderation endpoint for validating or resolving citizen feedback."""

    permission_classes = [IsEnvironmentalAdmin]

    def post(self, request, pk: int):
        fb = generics.get_object_or_404(UserFeedback, pk=pk)
        new_status = request.data.get("moderation_status")
        if new_status not in dict(UserFeedback.ModerationStatus.choices):
            return Response({"detail": "Invalid moderation_status."}, status=status.HTTP_400_BAD_REQUEST)
        fb.moderation_status = new_status
        fb.moderation_note = (request.data.get("moderation_note") or "").strip()
        fb.reviewed_by = request.user
        fb.reviewed_at = timezone.now()
        fb.save()
        return Response(UserFeedbackSerializer(fb).data)


class NotificationListView(generics.ListAPIView):
    """List current user's notifications."""

    serializer_class = UserNotificationSerializer

    def get_queryset(self):
        return UserNotification.objects.filter(user=self.request.user)


class NotificationMarkReadView(APIView):
    """Mark a notification (or all notifications) as read."""

    def post(self, request, pk: int | None = None):
        if pk is None:
            UserNotification.objects.filter(user=request.user, is_read=False).update(is_read=True)
            return Response({"detail": "All notifications marked as read."})
        notif = generics.get_object_or_404(UserNotification, pk=pk, user=request.user)
        notif.is_read = True
        notif.save(update_fields=["is_read"])
        return Response(UserNotificationSerializer(notif).data)
