"""Shared permissions and security utilities for EcoSort AI."""

from __future__ import annotations

import hashlib
import io
import os
from typing import Tuple

from django.conf import settings
from django.core.exceptions import ValidationError
from PIL import Image, UnidentifiedImageError
from rest_framework import permissions


def get_user_role(user) -> str:
    """Return canonical role for an authenticated user."""
    if not user or not user.is_authenticated:
        return "anonymous"
    if user.is_superuser:
        return "admin"
    profile = getattr(user, "profile", None)
    if profile is not None:
        return profile.role
    return "admin" if user.is_staff else "citizen"


def is_env_admin(user) -> bool:
    """Return True if user holds environmental administrator or platform admin privileges."""
    return get_user_role(user) in {"env_admin", "admin"}


class IsEnvironmentalAdmin(permissions.BasePermission):
    """Allow access only to Environmental Administrators or Platform Administrators."""

    message = "Environmental administrator or platform administrator role is required."

    def has_permission(self, request, view) -> bool:
        return bool(request.user and request.user.is_authenticated and is_env_admin(request.user))


class IsPlatformAdmin(permissions.BasePermission):
    """Allow access only to Platform Administrators."""

    message = "Platform administrator privileges are required."

    def has_permission(self, request, view) -> bool:
        return bool(request.user and request.user.is_authenticated and get_user_role(request.user) == "admin")


class IsNotRestricted(permissions.BasePermission):
    """Deny write operations for suspended or restricted accounts."""

    message = "Your account is currently restricted. Contact an administrator."

    def has_permission(self, request, view) -> bool:
        if request.method in permissions.SAFE_METHODS:
            return True
        if not request.user or not request.user.is_authenticated:
            return False
        from apps.accounts.models import UserProfile

        return not UserProfile.objects.filter(user=request.user, is_restricted=True).exists()


class IsOwnerOrAdmin(permissions.BasePermission):
    """Object-level permission allowing owners or environmental/platform admins."""

    owner_field = "user"

    def has_object_permission(self, request, view, obj) -> bool:
        if is_env_admin(request.user):
            return True
        owner_field = getattr(view, "owner_field", self.owner_field)
        return getattr(obj, owner_field, None) == request.user


def validate_uploaded_image(uploaded_file) -> Tuple[str, int, int]:
    """Validate uploaded image size, extension, MIME type, and actual binary decode.

    Returns (sha256_hex, width, height) or raises ValidationError.
    """
    if uploaded_file is None:
        raise ValidationError("No image file was provided.")

    max_bytes = getattr(settings, "MAX_IMAGE_UPLOAD_BYTES", 10 * 1024 * 1024)
    if uploaded_file.size > max_bytes:
        max_mb = max_bytes // (1024 * 1024)
        raise ValidationError(f"Image size exceeds the {max_mb} MB limit.")

    ext = os.path.splitext(uploaded_file.name or "")[1].lower()
    allowed_exts = getattr(settings, "ALLOWED_IMAGE_EXTENSIONS", {".jpg", ".jpeg", ".png", ".webp"})
    if ext not in allowed_exts:
        raise ValidationError("Unsupported file extension. Allowed formats: JPG, JPEG, PNG, WEBP.")

    content_type = getattr(uploaded_file, "content_type", "") or ""
    allowed_mimes = getattr(settings, "ALLOWED_IMAGE_MIME_TYPES", {"image/jpeg", "image/png", "image/webp"})
    if content_type and content_type.lower() not in allowed_mimes:
        raise ValidationError("Unsupported MIME type. Please upload a valid JPEG, PNG, or WEBP image.")

    raw_bytes = uploaded_file.read()
    uploaded_file.seek(0)
    if not raw_bytes:
        raise ValidationError("Uploaded image file is empty.")

    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.verify()
        with Image.open(io.BytesIO(raw_bytes)) as img:
            if img.format not in {"JPEG", "PNG", "WEBP"}:
                raise ValidationError("Decoded image format is not supported.")
            width, height = img.size
    except (UnidentifiedImageError, OSError, SyntaxError) as exc:
        raise ValidationError("File is not a valid or readable image.") from exc

    sha256_hex = hashlib.sha256(raw_bytes).hexdigest()
    return sha256_hex, width, height
