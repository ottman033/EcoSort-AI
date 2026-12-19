"""Serializers for authentication, profile management, and admin user governance."""

from __future__ import annotations

from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from apps.common import validate_uploaded_image

from .models import UserProfile

User = get_user_model()


class UserProfileSerializer(serializers.ModelSerializer):
    """Serialize user profile and role details."""

    username = serializers.CharField(source="user.username", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    first_name = serializers.CharField(source="user.first_name", required=False)
    last_name = serializers.CharField(source="user.last_name", required=False)

    class Meta:
        model = UserProfile
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "city",
            "neighborhood",
            "phone",
            "avatar",
            "bio",
            "preferences",
            "points",
            "is_restricted",
            "restriction_reason",
            "is_demo_data",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "role", "points", "is_restricted", "restriction_reason", "is_demo_data", "created_at", "updated_at"]

    def validate_avatar(self, value):
        if value is not None:
            validate_uploaded_image(value)
        return value

    def update(self, instance: UserProfile, validated_data: dict) -> UserProfile:
        user_data = validated_data.pop("user", {})
        if user_data:
            for attr, val in user_data.items():
                setattr(instance.user, attr, val)
            instance.user.save(update_fields=list(user_data.keys()))
        return super().update(instance, validated_data)


class RegisterSerializer(serializers.Serializer):
    """Register a new citizen account with password validation."""

    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    first_name = serializers.CharField(max_length=150, required=False, default="")
    last_name = serializers.CharField(max_length=150, required=False, default="")
    city = serializers.CharField(max_length=100, required=False, default="")
    neighborhood = serializers.CharField(max_length=120, required=False, default="")

    def validate_username(self, value: str) -> str:
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return value

    def validate_email(self, value: str) -> str:
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    def create(self, validated_data: dict):
        city = validated_data.pop("city", "")
        neighborhood = validated_data.pop("neighborhood", "")
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
            first_name=validated_data.get("first_name", ""),
            last_name=validated_data.get("last_name", ""),
        )
        profile = user.profile
        profile.city = city
        profile.neighborhood = neighborhood
        profile.role = UserProfile.Role.CITIZEN
        profile.save(update_fields=["city", "neighborhood", "role"])
        return user


class LoginSerializer(serializers.Serializer):
    """Validate login credentials."""

    username = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs: dict) -> dict:
        user = authenticate(username=attrs["username"], password=attrs["password"])
        if user is None:
            raise serializers.ValidationError("Invalid username or password.")
        if not user.is_active:
            raise serializers.ValidationError("This user account is disabled.")
        attrs["user"] = user
        return attrs


class PasswordResetSerializer(serializers.Serializer):
    """Self-service authenticated password change / reset."""

    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate_new_password(self, value: str) -> str:
        validate_password(value)
        return value


class AdminUserManageSerializer(serializers.ModelSerializer):
    """Admin serializer to inspect and moderate user roles and restrictions."""

    username = serializers.CharField(source="user.username", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    is_active = serializers.BooleanField(source="user.is_active", required=False)

    class Meta:
        model = UserProfile
        fields = [
            "id",
            "user_id",
            "username",
            "email",
            "role",
            "city",
            "neighborhood",
            "points",
            "is_restricted",
            "restriction_reason",
            "is_active",
            "is_demo_data",
            "created_at",
        ]
        read_only_fields = ["id", "user_id", "username", "email", "points", "is_demo_data", "created_at"]

    def update(self, instance: UserProfile, validated_data: dict) -> UserProfile:
        user_data = validated_data.pop("user", {})
        if "is_active" in user_data:
            instance.user.is_active = user_data["is_active"]
            instance.user.save(update_fields=["is_active"])
        return super().update(instance, validated_data)
