"""Admin registration for recycling centers."""

from django.contrib import admin

from .models import RecyclingCenter


@admin.register(RecyclingCenter)
class RecyclingCenterAdmin(admin.ModelAdmin):
    list_display = ("name", "city", "verification_status", "is_demo_data", "is_active")
    list_filter = ("verification_status", "is_demo_data", "city", "is_active")
    search_fields = ("name", "city", "neighborhood", "address")
