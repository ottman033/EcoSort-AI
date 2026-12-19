"""Models for recycling centers and drop-off points."""

from __future__ import annotations

from django.db import models

from apps.recycling.models import WasteCategory


class RecyclingCenter(models.Model):
    """Verified or clearly labeled demonstration recycling center."""

    class VerificationStatus(models.TextChoices):
        VERIFIED = "verified", "Verified"
        UNVERIFIED = "unverified", "Unverified"
        DEMO = "demo", "Demonstration Data"

    name = models.CharField(max_length=180)
    city = models.CharField(max_length=100, db_index=True)
    neighborhood = models.CharField(max_length=120, blank=True, default="")
    address = models.CharField(max_length=255, blank=True, default="")
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    accepted_categories = models.ManyToManyField(WasteCategory, related_name="recycling_centers", blank=True)
    opening_hours = models.CharField(max_length=180, blank=True, default="")
    contact_phone = models.CharField(max_length=50, blank=True, default="")
    contact_email = models.EmailField(blank=True, default="")
    website = models.URLField(blank=True, default="")
    verification_status = models.CharField(
        max_length=20,
        choices=VerificationStatus.choices,
        default=VerificationStatus.DEMO,
        db_index=True,
    )
    source_note = models.CharField(max_length=255, blank=True, default="")
    is_demo_data = models.BooleanField(default=True, db_index=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["city", "name"]
        indexes = [models.Index(fields=["city", "verification_status", "is_active"])]

    def __str__(self) -> str:
        return f"{self.name} ({self.city}) [{self.verification_status}]"
