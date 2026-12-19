"""Python scoring, validation, and achievement award service for Eco Challenges."""

from __future__ import annotations

from django.db import transaction
from django.utils import timezone

from apps.waste_classification.models import WasteScan

from .models import EcoChallenge, UserAchievement, UserChallenge


def _award_badges_if_eligible(user) -> list[str]:
    """Check milestone thresholds and award earned achievement badges."""
    awarded: list[str] = []
    completed_total = UserChallenge.objects.filter(user=user, status=UserChallenge.Status.COMPLETED).count()
    scan_total = WasteScan.objects.filter(user=user, status=WasteScan.Status.CLASSIFIED).count()

    candidates = [
        ("first_scan", "First Eco Scan", "Completed your first AI waste classification scan.", scan_total >= 1),
        ("five_scans", "Consistent Sorter", "Classified at least 5 waste items.", scan_total >= 5),
        ("first_challenge", "Challenge Finisher", "Completed your first environmental challenge.", completed_total >= 1),
        ("three_challenges", "Eco Advocate", "Completed 3 environmental challenges.", completed_total >= 3),
    ]
    for code, title, desc, eligible in candidates:
        if eligible:
            _, created = UserAchievement.objects.get_or_create(
                user=user, code=code, defaults={"title": title, "description": desc}
            )
            if created:
                awarded.append(code)
    return awarded


def record_challenge_progress(*, user, challenge: EcoChallenge, increment: int = 1, note: str = "") -> tuple[UserChallenge, dict]:
    """Advance user challenge progress with strict validation against verification_mode."""
    if increment < 1:
        raise ValueError("Progress increment must be at least 1.")

    with transaction.atomic():
        uc, _ = UserChallenge.objects.get_or_create(user=user, challenge=challenge)
        if uc.status == UserChallenge.Status.COMPLETED:
            return uc, {"detail": "Challenge already completed.", "newly_awarded_badges": []}

        if challenge.verification_mode == EcoChallenge.VerificationMode.SCAN_VERIFIED:
            scan_qs = WasteScan.objects.filter(
                user=user,
                status=WasteScan.Status.CLASSIFIED,
                created_at__gte=uc.joined_at,
            )
            if challenge.target_category_id:
                scan_qs = scan_qs.filter(result__category_id=challenge.target_category_id)
            verified_scans = scan_qs.count()
            if verified_scans <= uc.verified_scan_count:
                raise ValueError(
                    "This challenge requires verified AI waste scans after joining. "
                    "Complete a matching scan before claiming progress."
                )
            uc.verified_scan_count = verified_scans
            uc.progress_count = min(challenge.target_count, verified_scans)
        else:
            uc.self_reported_count += increment
            uc.progress_count = min(challenge.target_count, uc.progress_count + increment)

        newly_completed = False
        if uc.progress_count >= challenge.target_count and not uc.points_awarded:
            uc.status = UserChallenge.Status.COMPLETED
            uc.completed_at = timezone.now()
            uc.points_awarded = True
            profile = user.profile
            profile.points += challenge.points
            profile.save(update_fields=["points"])
            newly_completed = True

        uc.save()
        badges = _award_badges_if_eligible(user)

    return uc, {
        "newly_completed": newly_completed,
        "verification_mode": challenge.verification_mode,
        "newly_awarded_badges": badges,
    }
