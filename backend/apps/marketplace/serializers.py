"""Serializers for recyclable material offers."""

from rest_framework import serializers

from apps.common import validate_uploaded_image

from .models import MaterialOffer, OfferInterest


class OfferInterestSerializer(serializers.ModelSerializer):
    """Serialize manual expression of interest on a material offer."""

    interested_username = serializers.CharField(source="interested_user.username", read_only=True)

    class Meta:
        model = OfferInterest
        fields = ["id", "offer", "interested_username", "message", "contact_preference", "created_at"]
        read_only_fields = ["id", "offer", "interested_username", "created_at"]


class MaterialOfferSerializer(serializers.ModelSerializer):
    """Serialize MaterialOffer without automated matching scores."""

    owner_username = serializers.CharField(source="owner.username", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    interest_count = serializers.IntegerField(source="interests.count", read_only=True)

    class Meta:
        model = MaterialOffer
        fields = [
            "id",
            "owner_username",
            "category",
            "category_name",
            "category_slug",
            "title",
            "quantity",
            "unit",
            "condition_notes",
            "photo",
            "city",
            "area_name",
            "availability_window",
            "transfer_mode",
            "is_free",
            "price_note",
            "status",
            "is_demo_data",
            "interest_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "owner_username", "is_demo_data", "created_at", "updated_at"]

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError("Quantity must be greater than zero.")
        return value

    def validate_photo(self, value):
        if value is not None:
            validate_uploaded_image(value)
        return value
