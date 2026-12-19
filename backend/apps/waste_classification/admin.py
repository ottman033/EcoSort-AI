"""Admin configuration for waste scans."""

from django.contrib import admin

from .models import ClassificationResult, WasteScan


@admin.register(WasteScan)
class WasteScanAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "status", "city", "is_demo_data", "created_at")
    list_filter = ("status", "is_demo_data", "city")


@admin.register(ClassificationResult)
class ClassificationResultAdmin(admin.ModelAdmin):
    list_display = ("id", "detected_object", "category", "confidence_score", "confidence_tier", "user_corrected_category")
    list_filter = ("confidence_tier", "category")
