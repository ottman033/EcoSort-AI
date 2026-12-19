"""Views for browsing, creating, editing, withdrawing, and expressing interest in offers."""

from __future__ import annotations

from rest_framework import generics, permissions, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common import IsNotRestricted, is_env_admin
from apps.notifications.models import UserNotification

from .models import MaterialOffer, OfferInterest
from .serializers import MaterialOfferSerializer, OfferInterestSerializer


class MaterialOfferListCreateView(generics.ListCreateAPIView):
    """Browse/filter material offers or publish a new offer."""

    serializer_class = MaterialOfferSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    permission_classes = [permissions.IsAuthenticated, IsNotRestricted]

    def get_queryset(self):
        qs = MaterialOffer.objects.select_related("owner", "category").prefetch_related("interests")
        category = self.request.query_params.get("category")
        city = self.request.query_params.get("city")
        status_f = self.request.query_params.get("status")
        mode = self.request.query_params.get("transfer_mode")
        min_qty = self.request.query_params.get("min_quantity")
        mine = self.request.query_params.get("mine", "").lower() == "true"

        if mine:
            qs = qs.filter(owner=self.request.user)
        if category:
            qs = qs.filter(category__slug__iexact=category)
        if city:
            qs = qs.filter(city__icontains=city)
        if status_f:
            qs = qs.filter(status=status_f)
        if mode:
            qs = qs.filter(transfer_mode=mode)
        if min_qty:
            try:
                qs = qs.filter(quantity__gte=float(min_qty))
            except ValueError:
                pass
        return qs

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class MaterialOfferDetailView(generics.RetrieveUpdateAPIView):
    """View, edit, or withdraw a material offer (owner or admin only for edits)."""

    serializer_class = MaterialOfferSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    permission_classes = [permissions.IsAuthenticated, IsNotRestricted]
    queryset = MaterialOffer.objects.select_related("owner", "category").prefetch_related("interests")

    def perform_update(self, serializer):
        offer = self.get_object()
        if offer.owner != self.request.user and not is_env_admin(self.request.user):
            from rest_framework.exceptions import PermissionDenied

            raise PermissionDenied("Only the offer owner or an administrator can modify this listing.")
        serializer.save()


class OfferInterestView(APIView):
    """Submit or view manual expressions of interest on an available material offer."""

    permission_classes = [permissions.IsAuthenticated, IsNotRestricted]

    def get(self, request, pk: int):
        offer = generics.get_object_or_404(MaterialOffer, pk=pk)
        if offer.owner != request.user and not is_env_admin(request.user):
            return Response({"detail": "Only the offer owner or an admin can view inquiries."}, status=403)
        interests = offer.interests.select_related("interested_user").all()
        return Response(OfferInterestSerializer(interests, many=True).data)

    def post(self, request, pk: int):
        offer = generics.get_object_or_404(MaterialOffer, pk=pk)
        if offer.owner == request.user:
            return Response({"detail": "You cannot express interest in your own offer."}, status=400)
        if offer.status not in {MaterialOffer.Status.AVAILABLE, MaterialOffer.Status.UNDER_DISCUSSION}:
            return Response({"detail": "This offer is no longer open for inquiries."}, status=400)

        ser = OfferInterestSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        interest, created = OfferInterest.objects.update_or_create(
            offer=offer,
            interested_user=request.user,
            defaults={
                "message": ser.validated_data["message"],
                "contact_preference": ser.validated_data.get("contact_preference", ""),
            },
        )
        if created:
            UserNotification.objects.create(
                user=offer.owner,
                title=f"New interest in '{offer.title}'",
                message=f"{request.user.username} sent an inquiry about your material offer.",
                category="marketplace",
                reference_id=offer.id,
            )
        return Response(OfferInterestSerializer(interest).data, status=status.HTTP_201_CREATED)
