"""Automated security posture verification script for EcoSort AI."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
os.environ.setdefault("USE_SQLITE_FALLBACK", "True")

import django  # noqa: E402

django.setup()

from django.conf import settings  # noqa: E402


def run_security_audit() -> dict:
    """Verify Django security, upload constraints, password validators, and auth configuration."""
    checks = {
        "has_password_validators": len(settings.AUTH_PASSWORD_VALIDATORS) >= 4,
        "csrf_middleware_enabled": "django.middleware.csrf.CsrfViewMiddleware" in settings.MIDDLEWARE,
        "xframe_middleware_enabled": "django.middleware.clickjacking.XFrameOptionsMiddleware" in settings.MIDDLEWARE,
        "drf_default_auth_required": "rest_framework.permissions.IsAuthenticated"
        in settings.REST_FRAMEWORK.get("DEFAULT_PERMISSION_CLASSES", []),
        "drf_throttling_enabled": len(settings.REST_FRAMEWORK.get("DEFAULT_THROTTLE_CLASSES", [])) >= 2,
        "upload_size_capped_mb": getattr(settings, "MAX_IMAGE_UPLOAD_MB", 0) <= 10,
        "allowed_image_extensions_restricted": set(getattr(settings, "ALLOWED_IMAGE_EXTENSIONS", set()))
        <= {".jpg", ".jpeg", ".png", ".webp"},
        "cors_origins_explicit": len(getattr(settings, "CORS_ALLOWED_ORIGINS", [])) > 0,
    }
    return {"all_passed": all(checks.values()), "checks": checks}


if __name__ == "__main__":
    result = run_security_audit()
    print(json.dumps(result, indent=2))
    if not result["all_passed"]:
        sys.exit(1)
