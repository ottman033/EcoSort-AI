"""Models for daily/weekly eco challenges, verified user progress, and achievements."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from apps.recycling.models import WasteCategory


class EcoChallenge(models.Model):
    """Environmental challenge with explicit verification mode."""

    class Frequency(models.TextChoices):
        DAILY = "daily", "Daily"
        WEEKLY = "weekly", "Weekly"

    class VerificationMode(models.TextChoices):
        SELF_REPORTED = "self_reported", "Self-Reported Action"
        SCAN_VERIFIED = "scan_verified", "Verified by Waste Scans"

    slug = models.SlugField(max_length=80, unique=True)
    title = models.CharField(max_length=180)
    description = models.TextField()
    frequency = models.CharField(max_length=20, choices=Frequency.choices, default=Frequency.WEEKLY, db_index=True)
    target_category = models.ForeignKey(
        WasteCategory, on_delete=models.SET_NULL, null=True, blank=True, related_name="challenges"
    )
    target_count = models.PositiveIntegerField(default=3)
    points = models.PositiveIntegerField(default=50)
    verification_mode = models.CharField(
        max_length=20, choices=VerificationMode.choices, default=VerificationMode.SELF_REPORTED
    )
    is_active = models.BooleanField(default=True, db_index=True)
    is_demo_data = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["frequency", "-points", "title"]

    def __str__(self) -> str:
        return f"{self.title} ({self.frequency}, {self.verification_mode})"


class UserChallenge(models.Model):
    """Tracks a citizen's participation and validated progress in a challenge."""

    class Status(models.TextChoices):
        IN_PROGRESS = "in_progress", "In Progress"
        COMPLETED = "completed", "Completed"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="user_challenges")
    challenge = models.ForeignKey(EcoChallenge, on_delete=models.CASCADE, related_name="participants")
    progress_count = models.PositiveIntegerField(default=0)
    verified_scan_count = models.PositiveIntegerField(default=0)
    self_reported_count = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.IN_PROGRESS, db_index=True)
    points_awarded = models.BooleanField(default=False)
    joined_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = [("user", "challenge")]
        ordering = ["-joined_at"]


class UserAchievement(models.Model):
    """Milestone badges earned only upon verified challenge or platform actions."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="achievements")
    code = models.CharField(max_length=60)
    title = models.CharField(max_length=120)
    description = models.CharField(max_length=255)
    awarded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("user", "code")]
        ordering = ["-awarded_at"]
