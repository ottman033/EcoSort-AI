"""API views for AI Waste Scanner, history, manual correction, and scan feedback."""

from __future__ import annotations

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import generics, permissions, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from ai.vision.classifier import VisionModelUnavailableError
from apps.common import IsNotRestricted, IsOwnerOrAdmin
from apps.notifications.models import UserFeedback

from .models import WasteScan
from .serializers import (
    ScanCategoryCorrectionSerializer,
    ScanUploadSerializer,
    WasteScanSerializer,
)
from .services import _build_recycling_guidance, classify_and_store_scan


class WasteScanListCreateView(APIView):
    """List user's scan history or upload a new waste image for AI classification."""

    parser_classes = [MultiPartParser, FormParser]
    permission_classes = [permissions.IsAuthenticated, IsNotRestricted]

    def get(self, request):
        qs = WasteScan.objects.filter(user=request.user).select_related(
            "user", "result__category", "result__user_corrected_category"
        )
        category = request.query_params.get("category")
        if category:
            qs = qs.filter(result__category__slug__iexact=category)
        serializer = WasteScanSerializer(qs, many=True, context={"request": request})
        return Response({"count": qs.count(), "results": serializer.data})

    def post(self, request):
        input_ser = ScanUploadSerializer(data=request.data)
        input_ser.is_valid(raise_exception=True)
        try:
            scan = classify_and_store_scan(
                user=request.user,
                uploaded_file=input_ser.validated_data["image"],
                city=input_ser.validated_data.get("city", ""),
            )
        except DjangoValidationError as exc:
            return Response({"detail": exc.messages[0] if exc.messages else str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except VisionModelUnavailableError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except Exception as exc:
            return Response({"detail": f"Scan processing failed: {exc}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response(
            WasteScanSerializer(scan, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class WasteScanDetailView(generics.RetrieveDestroyAPIView):
    """Retrieve or delete a personal waste scan (deletes image file from disk too)."""

    serializer_class = WasteScanSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]
    queryset = WasteScan.objects.select_related("user", "result__category", "result__user_corrected_category")

    def perform_destroy(self, instance: WasteScan) -> None:
        if instance.image:
            instance.image.delete(save=False)
        instance.delete()


class WasteScanCorrectCategoryView(APIView):
    """Allow scan owner to manually confirm or correct the waste category."""

    permission_classes = [permissions.IsAuthenticated, IsNotRestricted]

    def post(self, request, pk: int):
        scan = generics.get_object_or_404(WasteScan.objects.select_related("result"), pk=pk)
        if scan.user != request.user:
            return Response({"detail": "You can only update your own scans."}, status=status.HTTP_403_FORBIDDEN)
        if not hasattr(scan, "result"):
            return Response({"detail": "Scan has no classification result."}, status=status.HTTP_400_BAD_REQUEST)

        serializer = ScanCategoryCorrectionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        corrected_cat = serializer.validated_data["category"]

        result = scan.result
        result.user_corrected_category = corrected_cat
        sorting, disposal, env_info = _build_recycling_guidance(
            category=corrected_cat,
            city=scan.city,
            default_note=result.environmental_information,
        )
        result.sorting_instructions = sorting
        result.disposal_recommendations = disposal
        result.environmental_information = env_info
        result.save()
        return Response(WasteScanSerializer(scan, context={"request": request}).data)


class WasteScanFeedbackView(APIView):
    """Submit classification accuracy feedback for administrator review."""

    permission_classes = [permissions.IsAuthenticated, IsNotRestricted]

    def post(self, request, pk: int):
        scan = generics.get_object_or_404(WasteScan, pk=pk)
        feedback = UserFeedback.objects.create(
            user=request.user,
            target_type=UserFeedback.TargetType.SCAN,
            target_id=scan.id,
            feedback_type=request.data.get("feedback_type", "incorrect_classification"),
            rating=request.data.get("rating"),
            comment=request.data.get("comment", ""),
            suggested_correction=request.data.get("suggested_correction", ""),
        )
        return Response(
            {
                "id": feedback.id,
                "moderation_status": feedback.moderation_status,
                "detail": "Feedback recorded for administrator review.",
            },
            status=status.HTTP_201_CREATED,
        )
