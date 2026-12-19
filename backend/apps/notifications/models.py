"""Models for cross-module user feedback, moderation audit records, and notifications."""

from __future__ import annotations

from django.conf import settings
from django.db import models


class UserFeedback(models.Model):
    """Citizen feedback and moderation queue across scans, rules, centers, pickups, reports, and offers."""

    class TargetType(models.TextChoices):
        SCAN = "scan", "AI Scan"
        RULE = "rule", "Recycling Rule"
        CENTER = "center", "Recycling Center"
        PICKUP = "pickup", "Pickup Request"
        REPORT = "report", "Waste Problem Report"
        OFFER = "offer", "Material Offer"
        GENERAL = "general", "Platform Suggestion"

    class ModerationStatus(models.TextChoices):
        PENDING = "pending", "Pending Review"
        VALIDATED = "validated", "Validated"
        RESOLVED = "resolved", "Resolved"
        REJECTED = "rejected", "Rejected"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="feedback_entries")
    target_type = models.CharField(max_length=20, choices=TargetType.choices, default=TargetType.GENERAL, db_index=True)
    target_id = models.PositiveIntegerField(null=True, blank=True)
    feedback_type = models.CharField(max_length=50, default="suggestion")
    rating = models.PositiveSmallIntegerField(null=True, blank=True)
    comment = models.TextField(blank=True, default="")
    suggested_correction = models.TextField(blank=True, default="")
    moderation_status = models.CharField(
        max_length=20, choices=ModerationStatus.choices, default=ModerationStatus.PENDING, db_index=True
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="moderated_feedback"
    )
    moderation_note = models.TextField(blank=True, default="")
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["target_type", "moderation_status"])]

    def __str__(self) -> str:
        return f"Feedback #{self.id} ({self.target_type} - {self.moderation_status})"


class UserNotification(models.Model):
    """In-app notification for citizen updates on requests, reports, and offers."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications")
    title = models.CharField(max_length=180)
    message = models.TextField()
    category = models.CharField(max_length=30, default="system")
    reference_id = models.PositiveIntegerField(null=True, blank=True)
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
