"""Models for waste scans and AI classification results."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from apps.recycling.models import WasteCategory


class WasteScan(models.Model):
    """Uploaded waste image scan belonging to a user."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        CLASSIFIED = "classified", "Classified"
        FAILED = "failed", "Failed"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="waste_scans")
    image = models.ImageField(upload_to="scans/%Y/%m/")
    image_sha256 = models.CharField(max_length=64, db_index=True)
    image_width = models.PositiveIntegerField(default=0)
    image_height = models.PositiveIntegerField(default=0)
    city = models.CharField(max_length=100, blank=True, default="")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True)
    error_message = models.TextField(blank=True, default="")
    is_demo_data = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["user", "created_at"])]

    def __str__(self) -> str:
        return f"Scan #{self.id} by {self.user.username} ({self.status})"


class ClassificationResult(models.Model):
    """Structured AI computer vision prediction and recycling guidance for a scan."""

    class ConfidenceTier(models.TextChoices):
        HIGH = "high", "High Confidence"
        MEDIUM = "medium", "Medium Confidence"
        LOW = "low", "Low Confidence"

    scan = models.OneToOneField(WasteScan, on_delete=models.CASCADE, related_name="result")
    detected_object = models.CharField(max_length=150)
    main_material = models.CharField(max_length=150)
    category = models.ForeignKey(WasteCategory, on_delete=models.PROTECT, related_name="classification_results")
    user_corrected_category = models.ForeignKey(
        WasteCategory,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="corrected_results",
    )
    confidence_score = models.FloatField()
    confidence_margin = models.FloatField(default=0.0)
    confidence_tier = models.CharField(max_length=20, choices=ConfidenceTier.choices, db_index=True)
    recyclability_status = models.CharField(max_length=60)
    possible_contamination = models.TextField(blank=True, default="")
    sorting_instructions = models.TextField(blank=True, default="")
    disposal_recommendations = models.TextField(blank=True, default="")
    environmental_information = models.TextField(blank=True, default="")
    uncertainty_message = models.TextField(blank=True, default="")
    top_candidates = models.JSONField(default=list, blank=True)
    diagnostics = models.JSONField(default=dict, blank=True)
    model_name = models.CharField(max_length=120)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    @property
    def effective_category(self) -> WasteCategory:
        return self.user_corrected_category or self.category

    def __str__(self) -> str:
        return f"{self.detected_object} -> {self.effective_category.name} ({self.confidence_score:.2f})"
