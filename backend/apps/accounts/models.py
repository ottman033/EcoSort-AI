"""Accounts models for EcoSort AI."""

from __future__ import annotations

from django.conf import settings
from django.db import models


class UserProfile(models.Model):
    """Extended user profile and RBAC role for citizens and administrators."""

    class Role(models.TextChoices):
        CITIZEN = "citizen", "Regular User / Citizen"
        ENV_ADMIN = "env_admin", "Environmental Administrator"
        ADMIN = "admin", "Platform Administrator"

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile")
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.CITIZEN, db_index=True)
    city = models.CharField(max_length=100, blank=True, default="")
    neighborhood = models.CharField(max_length=120, blank=True, default="")
    phone = models.CharField(max_length=32, blank=True, default="")
    avatar = models.ImageField(upload_to="avatars/", null=True, blank=True)
    bio = models.TextField(blank=True, default="")
    preferences = models.JSONField(default=dict, blank=True)
    points = models.PositiveIntegerField(default=0)
    is_restricted = models.BooleanField(default=False, db_index=True)
    restriction_reason = models.CharField(max_length=255, blank=True, default="")
    is_demo_data = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["role", "city"]),
        ]

    def __str__(self) -> str:
        return f"{self.user.username} ({self.role})"
