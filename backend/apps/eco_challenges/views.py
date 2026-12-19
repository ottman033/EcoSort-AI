"""Serializers and views for Eco Challenges, badges, and leaderboard."""

from __future__ import annotations

from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import UserProfile
from apps.common import IsEnvironmentalAdmin, IsNotRestricted

from .models import EcoChallenge, UserAchievement, UserChallenge
from .services import record_challenge_progress


class EcoChallengeSerializer(serializers.ModelSerializer):
    target_category_name = serializers.CharField(source="target_category.name", read_only=True, default=None)

    class Meta:
        model = EcoChallenge
        fields = [
            "id",
            "slug",
            "title",
            "description",
            "frequency",
            "target_category",
            "target_category_name",
            "target_count",
            "points",
            "verification_mode",
            "is_active",
            "is_demo_data",
        ]


class UserChallengeSerializer(serializers.ModelSerializer):
    challenge_detail = EcoChallengeSerializer(source="challenge", read_only=True)

    class Meta:
        model = UserChallenge
        fields = [
            "id",
            "challenge",
            "challenge_detail",
            "progress_count",
            "verified_scan_count",
            "self_reported_count",
            "status",
            "points_awarded",
            "joined_at",
            "completed_at",
        ]


class UserAchievementSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserAchievement
        fields = ["id", "code", "title", "description", "awarded_at"]


class ChallengeListCreateView(generics.ListCreateAPIView):
    """List challenges with current user's progress, badges, and rankings."""

    serializer_class = EcoChallengeSerializer

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.IsAuthenticated()]
        return [IsEnvironmentalAdmin()]

    def get_queryset(self):
        qs = EcoChallenge.objects.select_related("target_category").filter(is_active=True)
        freq = self.request.query_params.get("frequency")
        if freq:
            qs = qs.filter(frequency=freq)
        return qs

    def list(self, request, *args, **kwargs):
        challenges = self.get_queryset()
        user_progress = {
            uc.challenge_id: UserChallengeSerializer(uc).data
            for uc in UserChallenge.objects.filter(user=request.user).select_related("challenge__target_category")
        }
        badges = UserAchievementSerializer(UserAchievement.objects.filter(user=request.user), many=True).data
        leaderboard = list(
            UserProfile.objects.filter(is_restricted=False)
            .select_related("user")
            .order_by("-points", "user__username")[:10]
            .values("user__username", "city", "points", "is_demo_data")
        )
        return Response(
            {
                "challenges": EcoChallengeSerializer(challenges, many=True).data,
                "my_progress": user_progress,
                "my_achievements": badges,
                "my_points": request.user.profile.points,
                "leaderboard": leaderboard,
            }
        )


class ChallengeDetailAdminView(generics.RetrieveUpdateDestroyAPIView):
    """Admin endpoint to inspect, update, or deactivate challenges."""

    serializer_class = EcoChallengeSerializer
    permission_classes = [IsEnvironmentalAdmin]
    queryset = EcoChallenge.objects.all()


class ChallengeJoinView(APIView):
    """Join an active environmental challenge."""

    permission_classes = [permissions.IsAuthenticated, IsNotRestricted]

    def post(self, request, pk: int):
        challenge = generics.get_object_or_404(EcoChallenge, pk=pk, is_active=True)
        uc, created = UserChallenge.objects.get_or_create(user=request.user, challenge=challenge)
        return Response(
            {
                "joined": True,
                "newly_joined": created,
                "user_challenge": UserChallengeSerializer(uc).data,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class ChallengeProgressView(APIView):
    """Update challenge progress (distinguishing self_reported vs scan_verified)."""

    permission_classes = [permissions.IsAuthenticated, IsNotRestricted]

    def post(self, request, pk: int):
        challenge = generics.get_object_or_404(EcoChallenge, pk=pk, is_active=True)
        increment = request.data.get("increment", 1)
        try:
            inc = int(increment)
            uc, meta = record_challenge_progress(
                user=request.user,
                challenge=challenge,
                increment=inc,
                note=request.data.get("note", ""),
            )
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(
            {
                "user_challenge": UserChallengeSerializer(uc).data,
                "my_points": request.user.profile.points,
                **meta,
            }
        )
