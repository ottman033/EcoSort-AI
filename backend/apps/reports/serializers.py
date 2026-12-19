"""Serializers for waste problem reports and audit history."""

from __future__ import annotations

from rest_framework import serializers

from apps.common import is_env_admin, validate_uploaded_image

from .models import ReportStatusHistory, WasteProblemReport


class ReportStatusHistorySerializer(serializers.ModelSerializer):
    """Serialize report status transition history."""

    changed_by_username = serializers.CharField(source="changed_by.username", read_only=True, default="system")

    class Meta:
        model = ReportStatusHistory
        fields = ["id", "from_status", "to_status", "changed_by_username", "note", "created_at"]


class WasteProblemReportSerializer(serializers.ModelSerializer):
    """Serialize WasteProblemReport with privacy-aware coordinate handling."""

    reporter_username = serializers.CharField(source="reporter.username", read_only=True)
    assigned_admin_username = serializers.CharField(source="assigned_admin.username", read_only=True, default=None)
    ai_suggested_category_name = serializers.CharField(
        source="ai_suggested_category.name", read_only=True, default=None
    )
    status_history = ReportStatusHistorySerializer(many=True, read_only=True)

    class Meta:
        model = WasteProblemReport
        fields = [
            "id",
            "reporter_username",
            "report_type",
            "ai_suggested_type",
            "ai_suggested_category",
            "ai_suggested_category_name",
            "user_confirmed_type",
            "title",
            "description",
            "photo",
            "after_photo",
            "city",
            "area_name",
            "location_description",
            "location_consent",
            "latitude",
            "longitude",
            "privacy_obfuscated_lat",
            "privacy_obfuscated_lng",
            "urgency",
            "priority_score",
            "priority_explanation",
            "status",
            "assigned_admin",
            "assigned_admin_username",
            "suspected_duplicate_of",
            "duplicate_reason",
            "resolution_notes",
            "resolved_at",
            "is_demo_data",
            "created_at",
            "updated_at",
            "status_history",
        ]
        read_only_fields = [
            "id",
            "reporter_username",
            "ai_suggested_type",
            "ai_suggested_category",
            "privacy_obfuscated_lat",
            "privacy_obfuscated_lng",
            "priority_score",
            "priority_explanation",
            "status",
            "assigned_admin",
            "suspected_duplicate_of",
            "duplicate_reason",
            "resolution_notes",
            "resolved_at",
            "is_demo_data",
            "created_at",
            "updated_at",
        ]

    def validate_photo(self, value):
        if value is not None:
            validate_uploaded_image(value)
        return value

    def to_representation(self, instance: WasteProblemReport) -> dict:
        data = super().to_representation(instance)
        request = self.context.get("request")
        user = getattr(request, "user", None)
        is_owner = bool(user and user.is_authenticated and instance.reporter_id == user.id)
        if not (is_owner or is_env_admin(user)):
            # Hide exact coordinates from general public views; expose only obfuscated coordinates
            data["latitude"] = instance.privacy_obfuscated_lat
            data["longitude"] = instance.privacy_obfuscated_lng
            data["location_description"] = instance.area_name or instance.city
        return data
