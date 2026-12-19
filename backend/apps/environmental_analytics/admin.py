"""Admin registration for insight dismissals."""

from django.contrib import admin

from .models import AdminInsightDismissal


@admin.register(AdminInsightDismissal)
class AdminInsightDismissalAdmin(admin.ModelAdmin):
    list_display = ("admin_user", "insight_key", "dismissed_at")
