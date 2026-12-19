"""Geographical search service for recycling centers."""

from __future__ import annotations

import math
from typing import Optional

from django.db.models import Q, QuerySet

from .models import RecyclingCenter


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate great-circle distance in kilometers between two coordinates."""
    radius_km = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)
    a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    return round(2 * radius_km * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 2)


def search_recycling_centers(
    *,
    city: Optional[str] = None,
    area: Optional[str] = None,
    material: Optional[str] = None,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
    max_distance_km: Optional[float] = None,
    verified_only: bool = False,
) -> list[dict]:
    """Filter recycling centers in Python and attach distance when coordinates are supplied."""
    qs: QuerySet[RecyclingCenter] = (
        RecyclingCenter.objects.filter(is_active=True)
        .prefetch_related("accepted_categories")
        .distinct()
    )
    if verified_only:
        qs = qs.filter(verification_status=RecyclingCenter.VerificationStatus.VERIFIED)
    if city:
        qs = qs.filter(city__icontains=city.strip())
    if area:
        qs = qs.filter(Q(neighborhood__icontains=area.strip()) | Q(address__icontains=area.strip()))
    if material:
        term = material.strip()
        qs = qs.filter(
            Q(accepted_categories__slug__icontains=term)
            | Q(accepted_categories__name__icontains=term)
        )

    results = []
    for center in qs:
        dist = None
        if latitude is not None and longitude is not None and center.latitude is not None and center.longitude is not None:
            dist = haversine_km(latitude, longitude, center.latitude, center.longitude)
            if max_distance_km is not None and dist > max_distance_km:
                continue

        results.append(
            {
                "id": center.id,
                "name": center.name,
                "city": center.city,
                "neighborhood": center.neighborhood,
                "address": center.address or "Address unavailable",
                "latitude": center.latitude,
                "longitude": center.longitude,
                "accepted_categories": [
                    {"id": c.id, "slug": c.slug, "name": c.name}
                    for c in center.accepted_categories.all()
                ],
                "opening_hours": center.opening_hours or "Opening hours unavailable",
                "contact_phone": center.contact_phone or "Phone unavailable",
                "contact_email": center.contact_email or "Email unavailable",
                "website": center.website,
                "verification_status": center.verification_status,
                "source_note": center.source_note,
                "is_demo_data": center.is_demo_data,
                "distance_km": dist,
            }
        )

    if latitude is not None and longitude is not None:
        results.sort(key=lambda item: (item["distance_km"] is None, item["distance_km"] or 0.0))
    return results
