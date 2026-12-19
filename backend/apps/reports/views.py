"""Views for citizen waste problem reporting, map/hotspots, and admin resolution."""

from __future__ import annotations

from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from ai.vision.classifier import VisionModelUnavailableError, get_vision_classifier
from apps.common import (
    IsEnvironmentalAdmin,
    IsNotRestricted,
    IsOwnerOrAdmin,
    is_env_admin,
    validate_uploaded_image,
)
from apps.notifications.models import UserNotification
from apps.recycling.models import WasteCategory

from .models import ReportStatusHistory, WasteProblemReport
from .serializers import WasteProblemReportSerializer
from .services import (
    aggregate_hotspots,
    compute_explainable_priority,
    detect_suspected_duplicate,
    obfuscate_coordinates,
)

User = get_user_model()

CATEGORY_TO_REPORT_TYPE_HINT = {
    "electronic": WasteProblemReport.ReportType.ELECTRONIC_HAZARDOUS,
    "batteries": WasteProblemReport.ReportType.ELECTRONIC_HAZARDOUS,
    "hazardous": WasteProblemReport.ReportType.ELECTRONIC_HAZARDOUS,
    "mixed": WasteProblemReport.ReportType.ACCUMULATION_HOTSPOT,
}


class WasteProblemReportListCreateView(generics.ListCreateAPIView):
    """List reports (with filters) or create a new waste problem report."""

    serializer_class = WasteProblemReportSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    permission_classes = [permissions.IsAuthenticated, IsNotRestricted]

    def get_queryset(self):
        qs = WasteProblemReport.objects.select_related(
            "reporter", "assigned_admin", "ai_suggested_category"
        ).prefetch_related("status_history__changed_by")

        status_f = self.request.query_params.get("status")
        type_f = self.request.query_params.get("report_type")
        city_f = self.request.query_params.get("city")
        urgency_f = self.request.query_params.get("urgency")
        mine_only = self.request.query_params.get("mine", "").lower() == "true"

        if mine_only:
            qs = qs.filter(reporter=self.request.user)
        if status_f:
            qs = qs.filter(status=status_f)
        if type_f:
            qs = qs.filter(report_type=type_f)
        if city_f:
            qs = qs.filter(city__icontains=city_f)
        if urgency_f:
            qs = qs.filter(urgency=urgency_f)
        return qs

    def perform_create(self, serializer):
        lat = serializer.validated_data.get("latitude")
        lng = serializer.validated_data.get("longitude")
        consent = serializer.validated_data.get("location_consent", False)
        if not consent and (lat is not None or lng is not None):
            # Preserve manual pin only if explicitly submitted; store obfuscated coords regardless
            pass

        obf_lat, obf_lng = obfuscate_coordinates(lat, lng)
        with transaction.atomic():
            report: WasteProblemReport = serializer.save(
                reporter=self.request.user,
                privacy_obfuscated_lat=obf_lat,
                privacy_obfuscated_lng=obf_lng,
                status=WasteProblemReport.Status.SUBMITTED,
            )

            # Optional non-blocking AI visual suggestion when photo is present
            if report.photo and self.request.data.get("run_ai_suggestion", "true").lower() != "false":
                try:
                    prediction = get_vision_classifier().predict(report.photo.path)
                    cat = WasteCategory.objects.filter(slug=prediction.category_slug).first()
                    report.ai_suggested_category = cat
                    report.ai_suggested_type = CATEGORY_TO_REPORT_TYPE_HINT.get(
                        prediction.category_slug, WasteProblemReport.ReportType.ILLEGAL_DUMPING
                    )
                    report.image_embedding = prediction.image_embedding
                except VisionModelUnavailableError:
                    pass

            score, explanation = compute_explainable_priority(report)
            report.priority_score = score
            report.priority_explanation = explanation

            dup_target, dup_reason = detect_suspected_duplicate(report)
            if dup_target is not None:
                report.suspected_duplicate_of = dup_target
                report.duplicate_reason = dup_reason

            report.save()
            ReportStatusHistory.objects.create(
                report=report,
                from_status="",
                to_status=WasteProblemReport.Status.SUBMITTED,
                changed_by=self.request.user,
                note="Citizen report submitted.",
            )


class WasteProblemReportDetailView(generics.RetrieveUpdateAPIView):
    """Retrieve or update a waste problem report."""

    serializer_class = WasteProblemReportSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]
    owner_field = "reporter"
    queryset = WasteProblemReport.objects.select_related(
        "reporter", "assigned_admin", "ai_suggested_category"
    ).prefetch_related("status_history__changed_by")


class ReportAssignView(APIView):
    """Assign an internal responsible environmental/platform administrator to a report."""

    permission_classes = [IsEnvironmentalAdmin]

    def post(self, request, pk: int):
        report = generics.get_object_or_404(WasteProblemReport, pk=pk)
        assignee_id = request.data.get("assigned_admin") or request.user.id
        assignee = User.objects.filter(pk=assignee_id).first()
        if assignee is None or not is_env_admin(assignee):
            return Response(
                {"detail": "Assignee must be an authorized environmental or platform administrator."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            old_status = report.status
            report.assigned_admin = assignee
            if report.status in {WasteProblemReport.Status.SUBMITTED, WasteProblemReport.Status.REVIEWED}:
                report.status = WasteProblemReport.Status.ASSIGNED
                ReportStatusHistory.objects.create(
                    report=report,
                    from_status=old_status,
                    to_status=WasteProblemReport.Status.ASSIGNED,
                    changed_by=request.user,
                    note=f"Assigned to {assignee.username}.",
                )
            report.save()

        return Response(WasteProblemReportSerializer(report, context={"request": request}).data)


class ReportStatusUpdateView(APIView):
    """Transition report status (reviewed, assigned, in_progress, resolved, rejected_duplicate)."""

    permission_classes = [IsEnvironmentalAdmin]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def post(self, request, pk: int):
        report = generics.get_object_or_404(WasteProblemReport, pk=pk)
        target_status = request.data.get("status")
        note = (request.data.get("note") or "").strip()
        resolution_notes = (request.data.get("resolution_notes") or note).strip()
        after_photo = request.FILES.get("after_photo")

        if target_status not in dict(WasteProblemReport.Status.choices):
            return Response({"detail": "Invalid report status."}, status=status.HTTP_400_BAD_REQUEST)
        if not report.can_transition_to(target_status):
            return Response(
                {
                    "detail": f"Invalid transition from '{report.status}' to '{target_status}'.",
                    "allowed_transitions": sorted(report.ALLOWED_TRANSITIONS.get(report.status, set())),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if after_photo is not None:
            validate_uploaded_image(after_photo)

        with transaction.atomic():
            old_status = report.status
            report.status = target_status
            if resolution_notes:
                report.resolution_notes = resolution_notes
            if after_photo is not None:
                report.after_photo = after_photo
            if target_status == WasteProblemReport.Status.RESOLVED:
                report.resolved_at = timezone.now()
            report.save()

            ReportStatusHistory.objects.create(
                report=report,
                from_status=old_status,
                to_status=target_status,
                changed_by=request.user,
                note=note or resolution_notes or f"Status updated to {target_status}.",
            )
            UserNotification.objects.create(
                user=report.reporter,
                title=f"Waste Report #{report.id} Updated",
                message=f"Status is now '{report.get_status_display()}'. {note}".strip(),
                category="report",
                reference_id=report.id,
            )

        return Response(WasteProblemReportSerializer(report, context={"request": request}).data)


class ReportMapHotspotsView(APIView):
    """Return privacy-aware map markers and aggregated hotspot clusters."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        city = request.query_params.get("city")
        status_f = request.query_params.get("status")
        type_f = request.query_params.get("report_type")

        qs = WasteProblemReport.objects.exclude(status=WasteProblemReport.Status.REJECTED_DUPLICATE)
        if city:
            qs = qs.filter(city__icontains=city)
        if status_f:
            qs = qs.filter(status=status_f)
        if type_f:
            qs = qs.filter(report_type=type_f)

        markers = [
            {
                "id": r.id,
                "title": r.title,
                "report_type": r.report_type,
                "status": r.status,
                "urgency": r.urgency,
                "priority_score": r.priority_score,
                "city": r.city,
                "area_name": r.area_name,
                "latitude": r.privacy_obfuscated_lat,
                "longitude": r.privacy_obfuscated_lng,
                "is_demo_data": r.is_demo_data,
                "created_at": r.created_at,
            }
            for r in qs[:200]
        ]
        hotspots = aggregate_hotspots(city=city)
        return Response({"markers": markers, "hotspots": hotspots})
