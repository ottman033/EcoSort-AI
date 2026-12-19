"""Views for public recycling queries and administrator rule management."""

from __future__ import annotations

from django.db.models import Q
from rest_framework import generics, permissions

from apps.common import IsEnvironmentalAdmin

from .models import RecyclingRule, WasteCategory, WasteMaterial
from .serializers import RecyclingRuleSerializer, WasteCategorySerializer, WasteMaterialSerializer


class WasteCategoryListView(generics.ListCreateAPIView):
    """List waste categories (public read; admin create)."""

    serializer_class = WasteCategorySerializer
    queryset = WasteCategory.objects.all()
    pagination_class = None

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.AllowAny()]
        return [IsEnvironmentalAdmin()]


class WasteCategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update, or delete a waste category (admin write)."""

    serializer_class = WasteCategorySerializer
    queryset = WasteCategory.objects.all()

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.AllowAny()]
        return [IsEnvironmentalAdmin()]


class WasteMaterialListView(generics.ListCreateAPIView):
    """List or create waste materials with category filtering."""

    serializer_class = WasteMaterialSerializer

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.AllowAny()]
        return [IsEnvironmentalAdmin()]

    def get_queryset(self):
        qs = WasteMaterial.objects.select_related("category").all()
        category = self.request.query_params.get("category")
        search = self.request.query_params.get("search")
        if category:
            qs = qs.filter(Q(category__slug__iexact=category) | Q(category__name__iexact=category))
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(description__icontains=search))
        return qs


class WasteMaterialDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update, or delete a waste material."""

    serializer_class = WasteMaterialSerializer
    queryset = WasteMaterial.objects.select_related("category").all()

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.AllowAny()]
        return [IsEnvironmentalAdmin()]


class RecyclingRuleListView(generics.ListCreateAPIView):
    """Retrieve recycling rules filtered by category, city, and rule_source_type."""

    serializer_class = RecyclingRuleSerializer

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.AllowAny()]
        return [IsEnvironmentalAdmin()]

    def get_queryset(self):
        qs = RecyclingRule.objects.select_related("category", "material").filter(is_active=True)
        category = self.request.query_params.get("category")
        city = self.request.query_params.get("city")
        source_type = self.request.query_params.get("rule_source_type")
        if category:
            qs = qs.filter(Q(category__slug__iexact=category) | Q(category__name__iexact=category))
        if city:
            qs = qs.filter(Q(city__iexact=city) | Q(city=""))
        if source_type:
            qs = qs.filter(rule_source_type=source_type)
        return qs


class RecyclingRuleDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update, or delete a recycling rule (admin write)."""

    serializer_class = RecyclingRuleSerializer
    queryset = RecyclingRule.objects.select_related("category", "material").all()

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.AllowAny()]
        return [IsEnvironmentalAdmin()]
