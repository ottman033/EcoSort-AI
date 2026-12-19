"""Admin registration for eco challenges."""

from django.contrib import admin

from .models import EcoChallenge, UserAchievement, UserChallenge


@admin.register(EcoChallenge)
class EcoChallengeAdmin(admin.ModelAdmin):
    list_display = ("title", "frequency", "verification_mode", "target_count", "points", "is_active")
    list_filter = ("frequency", "verification_mode", "is_active")


@admin.register(UserChallenge)
class UserChallengeAdmin(admin.ModelAdmin):
    list_display = ("user", "challenge", "progress_count", "status", "points_awarded")


@admin.register(UserAchievement)
class UserAchievementAdmin(admin.ModelAdmin):
    list_display = ("user", "code", "title", "awarded_at")
