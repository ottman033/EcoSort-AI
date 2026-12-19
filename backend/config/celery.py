"""Optional Celery configuration for asynchronous vision and report-hotspot tasks."""

from __future__ import annotations

import os

try:
    from celery import Celery
except ImportError:  # Celery is optional when running synchronously without Redis
    Celery = None


def create_celery_app():
    """Instantiate Celery application configured via Django settings and REDIS_URL."""
    if Celery is None:
        return None
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    app = Celery("ecosort_ai")
    app.config_from_object("django.conf:settings", namespace="CELERY")
    app.conf.broker_url = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    app.conf.result_backend = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    app.autodiscover_tasks()
    return app


celery_app = create_celery_app()
