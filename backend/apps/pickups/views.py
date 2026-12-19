"""Views for citizen pickup requests and administrator workflow management."""

from __future__ import annotations

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common import IsEnvironmentalAdmin, IsNotRestricted, IsOwnerOrAdmin, is_env_admin
from apps.notifications.models import UserNotification

from .models import PickupRequest, RequestStatusHistory
from .serializers import PickupRequestSerializer, PickupStatusTransitionSerializer

User = get_user_model()


class PickupRequestListCreateView(generics.ListCreateAPIView):
    """Citizens create and view their requests; admins can view all requests."""

    serializer_class = PickupRequestSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    permission_classes = [permissions.IsAuthenticated, IsNotRestricted]

    def get_queryset(self):
        qs = PickupRequest.objects.select_related("user", "category", "assigned_admin").prefetch_related(
            "status_history__changed_by"
        )
        if not is_env_admin(self.request.user):
            qs = qs.filter(user=self.request.user)

        status_filter = self.request.query_params.get("status")
        city = self.request.query_params.get("city")
        req_type = self.request.query_params.get("request_type")
        if status_filter:
            qs = qs.filter(status=status_filter)
        if city:
            qs = qs.filter(city__icontains=city)
        if req_type:
            qs = qs.filter(request_type=req_type)
        return qs

    def perform_create(self, serializer):
        initial_status = (
            PickupRequest.Status.DRAFT
            if self.request.data.get("save_as_draft") in {True, "true", "True", "1"}
            else PickupRequest.Status.SUBMITTED
        )
        try:
            with transaction.atomic():
                pickup = serializer.save(user=self.request.user, status=initial_status)
                RequestStatusHistory.objects.create(
                    pickup_request=pickup,
                    from_status="",
                    to_status=initial_status,
                    changed_by=self.request.user,
                    note="Pickup request created.",
                )
        except DjangoValidationError as exc:
            from rest_framework.exceptions import ValidationError

            raise ValidationError(exc.messages) from exc


class PickupRequestDetailView(generics.RetrieveUpdateAPIView):
    """Retrieve or update editable fields of a pickup request."""

    serializer_class = PickupRequestSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    permission_classes = [permissions.IsAuthenticated, IsNotRestricted, IsOwnerOrAdmin]
    queryset = PickupRequest.objects.select_related("user", "category", "assigned_admin").prefetch_related(
        "status_history__changed_by"
    )

    def perform_update(self, serializer):
        instance: PickupRequest = self.get_object()
        if not is_env_admin(self.request.user):
            if instance.status not in PickupRequest.CITIZEN_EDITABLE_STATUSES:
                from rest_framework.exceptions import PermissionDenied

                raise PermissionDenied(
                    f"Citizens can only edit requests in draft or submitted state (current: {instance.status})."
                )
        submit_now = self.request.data.get("submit") in {True, "true", "True", "1"}
        if submit_now and instance.status == PickupRequest.Status.DRAFT:
            updated = serializer.save(status=PickupRequest.Status.SUBMITTED)
            RequestStatusHistory.objects.create(
                pickup_request=updated,
                from_status=PickupRequest.Status.DRAFT,
                to_status=PickupRequest.Status.SUBMITTED,
                changed_by=self.request.user,
                note="Draft submitted by citizen.",
            )
        else:
            serializer.save()


class PickupStatusUpdateView(APIView):
    """Authorized administrator status transition endpoint with state-machine & audit checks."""

    permission_classes = [IsEnvironmentalAdmin]

    def post(self, request, pk: int):
        pickup = generics.get_object_or_404(PickupRequest, pk=pk)
        ser = PickupStatusTransitionSerializer(data=request.data)
        ser.is_valid(raise_exception=True)

        target_status = ser.validated_data["status"]
        note = ser.validated_data.get("note", "")
        scheduled_for = ser.validated_data.get("scheduled_for")
        outcome_note = ser.validated_data.get("outcome_note", "")
        assigned_admin_id = ser.validated_data.get("assigned_admin")

        if target_status == pickup.status:
            return Response({"detail": f"Request is already in '{target_status}' status."}, status=400)
        if not pickup.can_transition_to(target_status):
            return Response(
                {
                    "detail": f"Invalid status transition from '{pickup.status}' to '{target_status}'.",
                    "allowed_transitions": sorted(pickup.ALLOWED_TRANSITIONS.get(pickup.status, set())),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        if target_status == PickupRequest.Status.SCHEDULED and not (scheduled_for or pickup.scheduled_for):
            return Response(
                {"detail": "A 'scheduled_for' date/time is required when scheduling a pickup."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            old_status = pickup.status
            pickup.status = target_status
            if scheduled_for is not None:
                pickup.scheduled_for = scheduled_for
            if note:
                pickup.admin_note = note
            if outcome_note:
                pickup.outcome_note = outcome_note
            if assigned_admin_id is not None:
                admin_user = User.objects.filter(pk=assigned_admin_id).first()
                if admin_user is None or not is_env_admin(admin_user):
                    return Response(
                        {"detail": "Assigned operator must be an authorized environmental or platform administrator."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                pickup.assigned_admin = admin_user
            elif pickup.assigned_admin is None:
                pickup.assigned_admin = request.user
            if target_status == PickupRequest.Status.COMPLETED:
                pickup.completed_at = timezone.now()

            pickup.save()
            RequestStatusHistory.objects.create(
                pickup_request=pickup,
                from_status=old_status,
                to_status=target_status,
                changed_by=request.user,
                note=note or outcome_note or f"Status updated to {target_status}.",
            )
            UserNotification.objects.create(
                user=pickup.user,
                title=f"Pickup Request #{pickup.id} Updated",
                message=f"Your pickup request is now '{pickup.get_status_display()}'. {note}".strip(),
                category="pickup",
                reference_id=pickup.id,
            )

        return Response(PickupRequestSerializer(pickup, context={"request": request}).data)


class PickupCancelView(APIView):
    """Cancel a pickup request (allowed for owner in early states, or admin before terminal states)."""

    permission_classes = [permissions.IsAuthenticated, IsNotRestricted]

    def post(self, request, pk: int):
        pickup = generics.get_object_or_404(PickupRequest, pk=pk)
        admin = is_env_admin(request.user)
        if not admin and pickup.user != request.user:
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)

        if not admin and pickup.status not in PickupRequest.CITIZEN_CANCELLABLE_STATUSES:
            return Response(
                {"detail": f"Citizens cannot cancel a request once it is '{pickup.status}'."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not pickup.can_transition_to(PickupRequest.Status.CANCELLED):
            return Response(
                {"detail": f"Cannot cancel a request in '{pickup.status}' state."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reason = (request.data.get("note") or "Cancelled by user.").strip()
        with transaction.atomic():
            old_status = pickup.status
            pickup.status = PickupRequest.Status.CANCELLED
            pickup.outcome_note = reason
            pickup.save(update_fields=["status", "outcome_note", "updated_at"])
            RequestStatusHistory.objects.create(
                pickup_request=pickup,
                from_status=old_status,
                to_status=PickupRequest.Status.CANCELLED,
                changed_by=request.user,
                note=reason,
            )

        return Response(PickupRequestSerializer(pickup, context={"request": request}).data)
