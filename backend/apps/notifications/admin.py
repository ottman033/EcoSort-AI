"""Admin registration for feedback and notifications."""

from django.contrib import admin

from .models import UserFeedback, UserNotification


@admin.register(UserFeedback)
class UserFeedbackAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "target_type", "feedback_type", "moderation_status", "created_at")
    list_filter = ("target_type", "moderation_status")


@admin.register(UserNotification)
class UserNotificationAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "title", "category", "is_read", "created_at")
    list_filter = ("category", "is_read")
