"""Pytest configuration and shared fixtures for EcoSort AI tests."""

import os

os.environ.setdefault("USE_SQLITE_FALLBACK", "True")

import io

import pytest
from django.contrib.auth import get_user_model
from django.core.management import call_command
from PIL import Image
from rest_framework.test import APIClient

from apps.accounts.models import UserProfile

User = get_user_model()


@pytest.fixture
def seeded_db(db):
    """Seed canonical categories, materials, rules, challenges, and demo centers."""
    call_command("seed_ecosort_data")


@pytest.fixture
def citizen_user(db):
    u = User.objects.create_user(username="citizen_test", email="cit@test.local", password="StrongPass2026!")
    u.profile.role = UserProfile.Role.CITIZEN
    u.profile.city = "Casablanca"
    u.profile.save()
    return u


@pytest.fixture
def env_admin_user(db):
    u = User.objects.create_user(username="envadmin_test", email="env@test.local", password="StrongPass2026!")
    u.profile.role = UserProfile.Role.ENV_ADMIN
    u.profile.city = "Casablanca"
    u.profile.save()
    return u


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def citizen_client(citizen_user):
    client = APIClient()
    client.force_authenticate(user=citizen_user)
    return client


@pytest.fixture
def admin_client(env_admin_user):
    client = APIClient()
    client.force_authenticate(user=env_admin_user)
    return client


def make_test_image_bytes(color=(30, 140, 80), size=(240, 240), fmt="PNG") -> io.BytesIO:
    buf = io.BytesIO()
    img = Image.new("RGB", size, color=color)
    img.save(buf, format=fmt)
    buf.seek(0)
    return buf
