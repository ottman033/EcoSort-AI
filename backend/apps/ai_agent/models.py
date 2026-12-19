"""Models for storing autonomous AI agent interactions and tool execution logs."""

from __future__ import annotations

from django.conf import settings
from django.db import models


class AgentInteraction(models.Model):
    """Persisted record of a user query and Python tool-backed agent response."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="agent_interactions")
    session_id = models.CharField(max_length=64, db_index=True, default="default")
    user_message = models.TextField()
    agent_response = models.TextField()
    intent = models.CharField(max_length=60, blank=True, default="")
    tools_called = models.JSONField(default=list, blank=True)
    tool_results = models.JSONField(default=dict, blank=True)
    uncertainty_notes = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
