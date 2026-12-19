"""Admin configuration for recycling models."""

from django.contrib import admin

from .models import RecyclingRule, WasteCategory, WasteMaterial


@admin.register(WasteCategory)
class WasteCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "recyclable_default", "hazard_level", "sorting_bin_color")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(WasteMaterial)
class WasteMaterialAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "recyclable", "updated_at")
    list_filter = ("category", "recyclable")
    search_fields = ("name", "description")


@admin.register(RecyclingRule)
class RecyclingRuleAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "city", "rule_source_type", "is_active")
    list_filter = ("rule_source_type", "category", "is_active", "city")
    search_fields = ("title", "instructions", "city")
