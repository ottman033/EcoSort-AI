"""Serializers for recycling centers."""

from rest_framework import serializers

from apps.recycling.models import WasteCategory
from apps.recycling.serializers import WasteCategorySerializer

from .models import RecyclingCenter


class RecyclingCenterSerializer(serializers.ModelSerializer):
    """Serialize RecyclingCenter with accepted categories and explicit demo/verification flags."""

    accepted_categories_detail = WasteCategorySerializer(source="accepted_categories", many=True, read_only=True)
    accepted_categories = serializers.PrimaryKeyRelatedField(
        queryset=WasteCategory.objects.all(), many=True, required=False
    )

    class Meta:
        model = RecyclingCenter
        fields = [
            "id",
            "name",
            "city",
            "neighborhood",
            "address",
            "latitude",
            "longitude",
            "accepted_categories",
            "accepted_categories_detail",
            "opening_hours",
            "contact_phone",
            "contact_email",
            "website",
            "verification_status",
            "source_note",
            "is_demo_data",
            "is_active",
            "updated_at",
        ]
