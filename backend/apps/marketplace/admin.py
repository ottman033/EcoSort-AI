"""Admin configuration for marketplace offers."""

from django.contrib import admin

from .models import MaterialOffer, OfferInterest


@admin.register(MaterialOffer)
class MaterialOfferAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "category", "quantity", "unit", "city", "status", "is_demo_data")
    list_filter = ("status", "category", "is_demo_data", "city")


@admin.register(OfferInterest)
class OfferInterestAdmin(admin.ModelAdmin):
    list_display = ("id", "offer", "interested_user", "created_at")
