"""Serializers for recycling categories, materials, and rules."""

from rest_framework import serializers

from .models import RecyclingRule, WasteCategory, WasteMaterial


class WasteCategorySerializer(serializers.ModelSerializer):
    """Serialize WasteCategory."""

    class Meta:
        model = WasteCategory
        fields = [
            "id",
            "slug",
            "name",
            "description",
            "recyclable_default",
            "hazard_level",
            "sorting_bin_color",
            "icon_name",
        ]


class WasteMaterialSerializer(serializers.ModelSerializer):
    """Serialize WasteMaterial with category metadata."""

    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)

    class Meta:
        model = WasteMaterial
        fields = [
            "id",
            "slug",
            "name",
            "category",
            "category_name",
            "category_slug",
            "description",
            "recyclable",
            "preparation_instructions",
            "sorting_instructions",
            "common_mistakes",
            "environmental_recommendations",
            "special_disposal_requirements",
        ]


class RecyclingRuleSerializer(serializers.ModelSerializer):
    """Serialize RecyclingRule with explicit provenance labeling."""

    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    material_name = serializers.CharField(source="material.name", read_only=True, default="")

    class Meta:
        model = RecyclingRule
        fields = [
            "id",
            "category",
            "category_name",
            "category_slug",
            "material",
            "material_name",
            "title",
            "city",
            "region",
            "rule_source_type",
            "source_attribution",
            "instructions",
            "preparation_steps",
            "prohibited_items",
            "is_active",
            "updated_at",
        ]
