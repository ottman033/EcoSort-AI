"""Models for local waste problem reports, audit history, and duplicate tracking."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from apps.recycling.models import WasteCategory


class WasteProblemReport(models.Model):
    """Citizen report for illegal dumping, overflowing bins, and waste hotspots."""

    class ReportType(models.TextChoices):
        ILLEGAL_DUMPING = "illegal_dumping", "Illegal Dumping"
        OVERFLOWING_BIN = "overflowing_bin", "Overflowing Public Bin"
        ACCUMULATION_HOTSPOT = "accumulation_hotspot", "Waste Accumulation / Hotspot"
        ABANDONED_BULKY = "abandoned_bulky", "Abandoned Bulky Item"
        CONSTRUCTION_DEBRIS = "construction_debris", "Construction Debris"
        ELECTRONIC_HAZARDOUS = "electronic_hazardous", "Electronic or Potentially Hazardous Waste"
        OTHER = "other", "Other Environmental / Waste Issue"

    class Urgency(models.TextChoices):
        LOW = "low", "Low"
        MEDIUM = "medium", "Medium"
        HIGH = "high", "High"

    class Status(models.TextChoices):
        SUBMITTED = "submitted", "Submitted"
        REVIEWED = "reviewed", "Reviewed"
        ASSIGNED = "assigned", "Assigned"
        IN_PROGRESS = "in_progress", "In Progress"
        RESOLVED = "resolved", "Resolved"
        REJECTED_DUPLICATE = "rejected_duplicate", "Rejected / Duplicate"

    ALLOWED_TRANSITIONS = {
        Status.SUBMITTED: {Status.REVIEWED, Status.ASSIGNED, Status.REJECTED_DUPLICATE},
        Status.REVIEWED: {Status.ASSIGNED, Status.IN_PROGRESS, Status.RESOLVED, Status.REJECTED_DUPLICATE},
        Status.ASSIGNED: {Status.IN_PROGRESS, Status.RESOLVED, Status.REJECTED_DUPLICATE},
        Status.IN_PROGRESS: {Status.RESOLVED, Status.REJECTED_DUPLICATE},
        Status.RESOLVED: set(),
        Status.REJECTED_DUPLICATE: set(),
    }

    reporter = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="waste_reports")
    report_type = models.CharField(max_length=30, choices=ReportType.choices, db_index=True)
    ai_suggested_type = models.CharField(max_length=30, blank=True, default="")
    ai_suggested_category = models.ForeignKey(
        WasteCategory, on_delete=models.SET_NULL, null=True, blank=True, related_name="suggested_reports"
    )
    user_confirmed_type = models.BooleanField(default=True)
    title = models.CharField(max_length=180)
    description = models.TextField()
    photo = models.ImageField(upload_to="reports/%Y/%m/", null=True, blank=True)
    after_photo = models.ImageField(upload_to="reports/resolved/%Y/%m/", null=True, blank=True)
    image_embedding = models.JSONField(default=list, blank=True)

    city = models.CharField(max_length=100, db_index=True)
    area_name = models.CharField(max_length=120, blank=True, default="", db_index=True)
    location_description = models.CharField(max_length=255, blank=True, default="")
    location_consent = models.BooleanField(default=False)
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    privacy_obfuscated_lat = models.FloatField(null=True, blank=True)
    privacy_obfuscated_lng = models.FloatField(null=True, blank=True)

    urgency = models.CharField(max_length=20, choices=Urgency.choices, default=Urgency.MEDIUM)
    priority_score = models.FloatField(default=0.0, db_index=True)
    priority_explanation = models.JSONField(default=dict, blank=True)

    status = models.CharField(max_length=25, choices=Status.choices, default=Status.SUBMITTED, db_index=True)
    assigned_admin = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_reports",
    )
    suspected_duplicate_of = models.ForeignKey(
        "self", on_delete=models.SET_NULL, null=True, blank=True, related_name="suspected_duplicates"
    )
    duplicate_reason = models.TextField(blank=True, default="")
    resolution_notes = models.TextField(blank=True, default="")
    resolved_at = models.DateTimeField(null=True, blank=True)
    is_demo_data = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-priority_score", "-created_at"]
        indexes = [
            models.Index(fields=["city", "status", "report_type"]),
            models.Index(fields=["area_name", "status"]),
        ]

    def can_transition_to(self, target_status: str) -> bool:
        return target_status in self.ALLOWED_TRANSITIONS.get(self.status, set())

    def __str__(self) -> str:
        return f"Report #{self.id}: {self.title} ({self.status})"


class ReportStatusHistory(models.Model):
    """Immutable audit log of waste problem report status changes."""

    report = models.ForeignKey(WasteProblemReport, on_delete=models.CASCADE, related_name="status_history")
    from_status = models.CharField(max_length=25, blank=True, default="")
    to_status = models.CharField(max_length=25)
    changed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    note = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
        verbose_name_plural = "Report status histories"
