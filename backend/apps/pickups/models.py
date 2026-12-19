"""Models and validated state machine for citizen waste pickup requests."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from apps.recycling.models import WasteCategory
from apps.waste_classification.models import WasteScan


class PickupRequest(models.Model):
    """Citizen waste collection request managed by authorized administrators."""

    class RequestType(models.TextChoices):
        RECYCLABLE_PICKUP = "recyclable_pickup", "Recyclable Material Pickup"
        EWASTE_PICKUP = "ewaste_pickup", "Electronic Waste Pickup"
        BULKY_PICKUP = "bulky_pickup", "Bulky Waste Pickup"
        HAZARDOUS_INQUIRY = "hazardous_inquiry", "Special / Hazardous Waste Inquiry"
        GENERAL_ASSISTANCE = "general_assistance", "General Waste-Management Assistance"

    class Unit(models.TextChoices):
        KG = "kg", "Kilograms (kg)"
        BAGS = "bags", "Bags"
        ITEMS = "items", "Items / Units"
        LITERS = "liters", "Liters (Volume)"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        SUBMITTED = "submitted", "Submitted"
        UNDER_REVIEW = "under_review", "Under Review"
        SCHEDULED = "scheduled", "Scheduled"
        IN_PROGRESS = "in_progress", "In Progress"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"
        REJECTED = "rejected", "Rejected / Unable to Fulfill"

    ALLOWED_TRANSITIONS = {
        Status.DRAFT: {Status.SUBMITTED, Status.CANCELLED},
        Status.SUBMITTED: {Status.UNDER_REVIEW, Status.SCHEDULED, Status.CANCELLED, Status.REJECTED},
        Status.UNDER_REVIEW: {Status.SCHEDULED, Status.IN_PROGRESS, Status.CANCELLED, Status.REJECTED},
        Status.SCHEDULED: {Status.IN_PROGRESS, Status.COMPLETED, Status.CANCELLED, Status.REJECTED},
        Status.IN_PROGRESS: {Status.COMPLETED, Status.CANCELLED, Status.REJECTED},
        Status.COMPLETED: set(),
        Status.CANCELLED: set(),
        Status.REJECTED: set(),
    }

    CITIZEN_EDITABLE_STATUSES = {Status.DRAFT, Status.SUBMITTED}
    CITIZEN_CANCELLABLE_STATUSES = {Status.DRAFT, Status.SUBMITTED, Status.UNDER_REVIEW, Status.SCHEDULED}

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="pickup_requests")
    source_scan = models.ForeignKey(
        WasteScan, on_delete=models.SET_NULL, null=True, blank=True, related_name="pickup_requests"
    )
    category = models.ForeignKey(WasteCategory, on_delete=models.PROTECT, related_name="pickup_requests")
    request_type = models.CharField(
        max_length=30, choices=RequestType.choices, default=RequestType.RECYCLABLE_PICKUP, db_index=True
    )
    quantity = models.DecimalField(max_digits=8, decimal_places=2)
    unit = models.CharField(max_length=20, choices=Unit.choices, default=Unit.KG)
    photo = models.ImageField(upload_to="pickups/%Y/%m/", null=True, blank=True)
    city = models.CharField(max_length=100, db_index=True)
    neighborhood = models.CharField(max_length=120, blank=True, default="")
    pickup_address = models.CharField(max_length=255)
    instructions = models.TextField(blank=True, default="")
    preferred_window = models.CharField(max_length=120, blank=True, default="")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.SUBMITTED, db_index=True)
    assigned_admin = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_pickups",
    )
    scheduled_for = models.DateTimeField(null=True, blank=True)
    admin_note = models.TextField(blank=True, default="")
    outcome_note = models.TextField(blank=True, default="")
    completed_at = models.DateTimeField(null=True, blank=True)
    is_demo_data = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "status"]),
            models.Index(fields=["city", "status"]),
        ]

    def can_transition_to(self, target_status: str) -> bool:
        return target_status in self.ALLOWED_TRANSITIONS.get(self.status, set())

    def __str__(self) -> str:
        return f"Pickup #{self.id} ({self.category.name} - {self.status})"


class RequestStatusHistory(models.Model):
    """Immutable audit trail for pickup request status changes."""

    pickup_request = models.ForeignKey(PickupRequest, on_delete=models.CASCADE, related_name="status_history")
    from_status = models.CharField(max_length=20, blank=True, default="")
    to_status = models.CharField(max_length=20)
    changed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    note = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
        verbose_name_plural = "Request status histories"

    def __str__(self) -> str:
        return f"Pickup #{self.pickup_request_id}: {self.from_status} -> {self.to_status}"
