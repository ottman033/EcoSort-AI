"""Admin configuration for pickup requests."""

from django.contrib import admin

from .models import PickupRequest, RequestStatusHistory


@admin.register(PickupRequest)
class PickupRequestAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "category", "request_type", "status", "city", "is_demo_data", "created_at")
    list_filter = ("status", "request_type", "is_demo_data", "city")
    search_fields = ("pickup_address", "city", "user__username")


@admin.register(RequestStatusHistory)
class RequestStatusHistoryAdmin(admin.ModelAdmin):
    list_display = ("pickup_request", "from_status", "to_status", "changed_by", "created_at")
    readonly_fields = ("pickup_request", "from_status", "to_status", "changed_by", "note", "created_at")
