"""Models for simple recyclable material offers and manual interest expressions."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from apps.recycling.models import WasteCategory


class MaterialOffer(models.Model):
    """Citizen or labeled-partner recyclable material offer."""

    class TransferMode(models.TextChoices):
        PICKUP = "pickup", "Pickup"
        DROP_OFF = "drop_off", "Drop-off"
        EITHER = "either", "Pickup or Drop-off"

    class Status(models.TextChoices):
        AVAILABLE = "available", "Available"
        UNDER_DISCUSSION = "under_discussion", "Under Discussion"
        COMPLETED = "completed", "Completed"
        WITHDRAWN = "withdrawn", "Withdrawn"
        EXPIRED = "expired", "Expired"

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="material_offers")
    category = models.ForeignKey(WasteCategory, on_delete=models.PROTECT, related_name="material_offers")
    title = models.CharField(max_length=180)
    quantity = models.DecimalField(max_digits=8, decimal_places=2)
    unit = models.CharField(max_length=30, default="kg")
    condition_notes = models.TextField(blank=True, default="")
    photo = models.ImageField(upload_to="marketplace/%Y/%m/", null=True, blank=True)
    city = models.CharField(max_length=100, db_index=True)
    area_name = models.CharField(max_length=120, blank=True, default="")
    availability_window = models.CharField(max_length=140, blank=True, default="")
    transfer_mode = models.CharField(max_length=20, choices=TransferMode.choices, default=TransferMode.EITHER)
    is_free = models.BooleanField(default=True)
    price_note = models.CharField(max_length=80, blank=True, default="Free for collection")
    status = models.CharField(max_length=25, choices=Status.choices, default=Status.AVAILABLE, db_index=True)
    is_demo_data = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["city", "status", "category"])]

    def __str__(self) -> str:
        return f"{self.title} ({self.quantity} {self.unit}) [{self.status}]"


class OfferInterest(models.Model):
    """Manual contact / expression of interest submitted by a user."""

    offer = models.ForeignKey(MaterialOffer, on_delete=models.CASCADE, related_name="interests")
    interested_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="offer_interests"
    )
    message = models.TextField()
    contact_preference = models.CharField(max_length=120, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        unique_together = [("offer", "interested_user")]
