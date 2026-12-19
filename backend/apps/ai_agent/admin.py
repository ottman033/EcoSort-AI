"""Admin registration for AI agent interactions."""

from django.contrib import admin

from .models import AgentInteraction


@admin.register(AgentInteraction)
class AgentInteractionAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "intent", "created_at")
    list_filter = ("intent", "created_at")
