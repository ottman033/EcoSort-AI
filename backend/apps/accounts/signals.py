"""Signals for automatically creating UserProfile records."""

from django.conf import settings
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import UserProfile


@receiver(post_save, sender=settings.AUTH_USER_MODEL)
def create_or_ensure_user_profile(sender, instance, created: bool, **kwargs) -> None:
    """Ensure every User has an associated UserProfile."""
    if created:
        default_role = UserProfile.Role.ADMIN if instance.is_superuser else UserProfile.Role.CITIZEN
        UserProfile.objects.get_or_create(user=instance, defaults={"role": default_role})
