"""Admin registration for waste problem reports."""

from django.contrib import admin

from .models import ReportStatusHistory, WasteProblemReport


@admin.register(WasteProblemReport)
class WasteProblemReportAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "report_type", "city", "status", "priority_score", "is_demo_data", "created_at")
    list_filter = ("status", "report_type", "urgency", "is_demo_data", "city")
    search_fields = ("title", "description", "city", "area_name")


@admin.register(ReportStatusHistory)
class ReportStatusHistoryAdmin(admin.ModelAdmin):
    list_display = ("report", "from_status", "to_status", "changed_by", "created_at")
