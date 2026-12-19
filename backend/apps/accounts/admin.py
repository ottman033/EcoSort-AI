"""Django Admin configuration for accounts."""

from django.contrib import admin

from .models import UserProfile


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "role", "city", "points", "is_restricted", "is_demo_data", "created_at")
    list_filter = ("role", "is_restricted", "is_demo_data", "city")
    search_fields = ("user__username", "user__email", "city", "neighborhood")
