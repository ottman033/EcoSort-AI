"""Serializers for waste scans and classification results."""

from rest_framework import serializers

from apps.recycling.models import WasteCategory

from .models import ClassificationResult, WasteScan


class ClassificationResultSerializer(serializers.ModelSerializer):
    """Serialize AI prediction result with effective category and uncertainty details."""

    category_slug = serializers.CharField(source="category.slug", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    effective_category_slug = serializers.CharField(source="effective_category.slug", read_only=True)
    effective_category_name = serializers.CharField(source="effective_category.name", read_only=True)
    user_corrected_category_slug = serializers.CharField(
        source="user_corrected_category.slug", read_only=True, default=None
    )

    class Meta:
        model = ClassificationResult
        fields = [
            "id",
            "detected_object",
            "main_material",
            "category",
            "category_slug",
            "category_name",
            "user_corrected_category",
            "user_corrected_category_slug",
            "effective_category_slug",
            "effective_category_name",
            "confidence_score",
            "confidence_margin",
            "confidence_tier",
            "recyclability_status",
            "possible_contamination",
            "sorting_instructions",
            "disposal_recommendations",
            "environmental_information",
            "uncertainty_message",
            "top_candidates",
            "diagnostics",
            "model_name",
            "created_at",
        ]


class WasteScanSerializer(serializers.ModelSerializer):
    """Serialize WasteScan with nested ClassificationResult."""

    result = ClassificationResultSerializer(read_only=True)
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = WasteScan
        fields = [
            "id",
            "username",
            "image",
            "image_sha256",
            "image_width",
            "image_height",
            "city",
            "status",
            "error_message",
            "is_demo_data",
            "created_at",
            "result",
        ]


class ScanUploadSerializer(serializers.Serializer):
    """Input serializer for uploading a waste image."""

    image = serializers.ImageField()
    city = serializers.CharField(max_length=100, required=False, default="")


class ScanCategoryCorrectionSerializer(serializers.Serializer):
    """Allow user to manually select/correct waste category for a scan."""

    category_slug = serializers.SlugRelatedField(
        slug_field="slug",
        queryset=WasteCategory.objects.all(),
        source="category",
    )
