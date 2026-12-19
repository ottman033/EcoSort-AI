"""Serializers for pickup requests and audit history."""

from __future__ import annotations

from rest_framework import serializers

from apps.common import validate_uploaded_image

from .models import PickupRequest, RequestStatusHistory


class RequestStatusHistorySerializer(serializers.ModelSerializer):
    """Serialize pickup status transition audit entry."""

    changed_by_username = serializers.CharField(source="changed_by.username", read_only=True, default="system")

    class Meta:
        model = RequestStatusHistory
        fields = ["id", "from_status", "to_status", "changed_by_username", "note", "created_at"]


class PickupRequestSerializer(serializers.ModelSerializer):
    """Serialize PickupRequest with category, owner, and audit timeline."""

    username = serializers.CharField(source="user.username", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    assigned_admin_username = serializers.CharField(source="assigned_admin.username", read_only=True, default=None)
    status_history = RequestStatusHistorySerializer(many=True, read_only=True)
    service_disclaimer = serializers.SerializerMethodField()

    class Meta:
        model = PickupRequest
        fields = [
            "id",
            "username",
            "source_scan",
            "category",
            "category_name",
            "category_slug",
            "request_type",
            "quantity",
            "unit",
            "photo",
            "city",
            "neighborhood",
            "pickup_address",
            "instructions",
            "preferred_window",
            "status",
            "assigned_admin",
            "assigned_admin_username",
            "scheduled_for",
            "admin_note",
            "outcome_note",
            "completed_at",
            "is_demo_data",
            "created_at",
            "updated_at",
            "status_history",
            "service_disclaimer",
        ]
        read_only_fields = [
            "id",
            "username",
            "status",
            "assigned_admin",
            "scheduled_for",
            "admin_note",
            "outcome_note",
            "completed_at",
            "is_demo_data",
            "created_at",
            "updated_at",
        ]

    def get_service_disclaimer(self, obj: PickupRequest) -> str:
        if obj.request_type == PickupRequest.RequestType.HAZARDOUS_INQUIRY:
            return (
                "Hazardous/special items require authorized facility referral. "
                "Do not handle leaking chemicals or damaged batteries unsafely."
            )
        return (
            "Collection scheduling depends on administrator review and local availability; "
            "demonstration records do not represent live municipal dispatch."
        )

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError("Quantity must be greater than zero.")
        return value

    def validate_photo(self, value):
        if value is not None:
            validate_uploaded_image(value)
        return value


class PickupStatusTransitionSerializer(serializers.Serializer):
    """Admin status transition payload."""

    status = serializers.ChoiceField(choices=PickupRequest.Status.choices)
    note = serializers.CharField(required=False, allow_blank=True, default="")
    scheduled_for = serializers.DateTimeField(required=False, allow_null=True)
    outcome_note = serializers.CharField(required=False, allow_blank=True, default="")
    assigned_admin = serializers.IntegerField(required=False, allow_null=True)
