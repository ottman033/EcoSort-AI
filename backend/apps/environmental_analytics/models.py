"""Models for administrator operational insight dismissals."""

from __future__ import annotations

from django.conf import settings
from django.db import models


class AdminInsightDismissal(models.Model):
    """Stores administrator dismissals/flags on data-derived operational insights."""

    admin_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="dismissed_insights"
    )
    insight_key = models.CharField(max_length=120, db_index=True)
    reason = models.CharField(max_length=255, blank=True, default="")
    dismissed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("admin_user", "insight_key")]
        ordering = ["-dismissed_at"]
