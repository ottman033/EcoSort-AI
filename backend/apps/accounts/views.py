"""Views for user authentication, profile, activity history, and admin user management."""

from __future__ import annotations

from rest_framework import generics, permissions, status
from rest_framework.authtoken.models import Token
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common import IsEnvironmentalAdmin, IsPlatformAdmin

from .models import UserProfile
from .serializers import (
    AdminUserManageSerializer,
    LoginSerializer,
    PasswordResetSerializer,
    RegisterSerializer,
    UserProfileSerializer,
)


class RegisterView(APIView):
    """Register a new citizen account and issue an API token."""

    authentication_classes = []
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {
                "token": token.key,
                "user": UserProfileSerializer(user.profile).data,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    """Authenticate a user and return their API token and profile."""

    authentication_classes = []
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {
                "token": token.key,
                "user": UserProfileSerializer(user.profile).data,
            }
        )


class LogoutView(APIView):
    """Invalidate the current API token."""

    def post(self, request):
        if request.auth:
            request.auth.delete()
        return Response({"detail": "Logged out successfully."})


class PasswordResetView(APIView):
    """Change password for the currently authenticated user."""

    def post(self, request):
        serializer = PasswordResetSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not request.user.check_password(serializer.validated_data["current_password"]):
            return Response({"current_password": ["Incorrect current password."]}, status=status.HTTP_400_BAD_REQUEST)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        return Response({"detail": "Password updated successfully."})


class ProfileView(APIView):
    """Retrieve or update the authenticated user's profile."""

    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get(self, request):
        return Response(UserProfileSerializer(request.user.profile).data)

    def patch(self, request):
        serializer = UserProfileSerializer(request.user.profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class UserActivityView(APIView):
    """Return summarized citizen activity across scans, pickups, reports, offers, and challenges."""

    def get(self, request):
        from apps.eco_challenges.models import UserChallenge
        from apps.marketplace.models import MaterialOffer
        from apps.pickups.models import PickupRequest
        from apps.reports.models import WasteProblemReport
        from apps.waste_classification.models import WasteScan

        user = request.user
        scans = list(
            WasteScan.objects.filter(user=user)
            .select_related("result__category")
            .order_by("-created_at")[:10]
            .values(
                "id",
                "created_at",
                "result__detected_object",
                "result__confidence_tier",
                "result__category__name",
            )
        )
        pickups = list(
            PickupRequest.objects.filter(user=user)
            .select_related("category")
            .order_by("-created_at")[:10]
            .values("id", "request_type", "status", "city", "created_at", "category__name")
        )
        reports = list(
            WasteProblemReport.objects.filter(reporter=user)
            .order_by("-created_at")[:10]
            .values("id", "report_type", "status", "city", "priority_score", "created_at")
        )
        offers = list(
            MaterialOffer.objects.filter(owner=user)
            .order_by("-created_at")[:10]
            .values("id", "title", "status", "city", "created_at")
        )
        challenges = list(
            UserChallenge.objects.filter(user=user)
            .select_related("challenge")
            .order_by("-joined_at")[:10]
            .values("id", "challenge__title", "progress_count", "status", "joined_at")
        )

        return Response(
            {
                "counts": {
                    "scans": WasteScan.objects.filter(user=user).count(),
                    "pickups": PickupRequest.objects.filter(user=user).count(),
                    "reports": WasteProblemReport.objects.filter(reporter=user).count(),
                    "offers": MaterialOffer.objects.filter(owner=user).count(),
                    "challenges": UserChallenge.objects.filter(user=user).count(),
                },
                "recent": {
                    "scans": scans,
                    "pickups": pickups,
                    "reports": reports,
                    "offers": offers,
                    "challenges": challenges,
                },
            }
        )


class AdminUserListView(generics.ListAPIView):
    """List all user profiles for administrators."""

    serializer_class = AdminUserManageSerializer
    permission_classes = [IsEnvironmentalAdmin]
    queryset = UserProfile.objects.select_related("user").order_by("-created_at")


class AdminUserDetailView(generics.RetrieveUpdateAPIView):
    """Update user restriction status or role (role changes restricted to Platform Admin)."""

    serializer_class = AdminUserManageSerializer
    permission_classes = [IsEnvironmentalAdmin]
    queryset = UserProfile.objects.select_related("user")

    def perform_update(self, serializer):
        new_role = serializer.validated_data.get("role")
        if new_role and new_role != serializer.instance.role:
            if not IsPlatformAdmin().has_permission(self.request, self):
                from rest_framework.exceptions import PermissionDenied

                raise PermissionDenied("Only Platform Administrators can modify user roles.")
        serializer.save()
