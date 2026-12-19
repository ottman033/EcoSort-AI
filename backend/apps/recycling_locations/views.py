"""Views for recycling center discovery and admin management."""

from __future__ import annotations

from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common import IsEnvironmentalAdmin

from .models import RecyclingCenter
from .serializers import RecyclingCenterSerializer
from .services import search_recycling_centers


class RecyclingCenterListView(generics.ListCreateAPIView):
    """List recycling centers (public read; admin create)."""

    serializer_class = RecyclingCenterSerializer
    queryset = RecyclingCenter.objects.filter(is_active=True).prefetch_related("accepted_categories")

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.AllowAny()]
        return [IsEnvironmentalAdmin()]


class RecyclingCenterDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Retrieve, update, or delete a recycling center."""

    serializer_class = RecyclingCenterSerializer
    queryset = RecyclingCenter.objects.prefetch_related("accepted_categories").all()

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.AllowAny()]
        return [IsEnvironmentalAdmin()]


class RecyclingCenterSearchView(APIView):
    """Search recycling centers by city, area, waste material, and optional proximity."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        lat_raw = request.query_params.get("latitude")
        lng_raw = request.query_params.get("longitude")
        dist_raw = request.query_params.get("max_distance_km")

        try:
            lat = float(lat_raw) if lat_raw else None
            lng = float(lng_raw) if lng_raw else None
            max_dist = float(dist_raw) if dist_raw else None
        except ValueError:
            return Response({"detail": "Invalid numeric coordinates or max_distance_km."}, status=400)

        results = search_recycling_centers(
            city=request.query_params.get("city"),
            area=request.query_params.get("area"),
            material=request.query_params.get("material"),
            latitude=lat,
            longitude=lng,
            max_distance_km=max_dist,
            verified_only=request.query_params.get("verified_only", "").lower() == "true",
        )
        return Response({"count": len(results), "results": results})
