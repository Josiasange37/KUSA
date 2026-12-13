"""Signed, expiring email-verification tokens.

A token carries the user id and the address it was sent to, signed with its
own salt and timestamped, so it is valid for ``TOKEN_MAX_AGE`` and only for
that address.
"""

from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core import signing
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import EmailVerification

TOKEN_SALT = "kusa.accounts.email-verification"
TOKEN_MAX_AGE = timedelta(days=3)
LANGS = {"fr", "en"}


def clean_lang(lang: str | None) -> str:
    return lang if lang in LANGS else "fr"


def make_token(user) -> str:
    return signing.TimestampSigner(salt=TOKEN_SALT).sign_object({"u": user.pk, "e": user.email.lower()}, compress=True)


def user_for_token(token: str):
    """The active user the token was issued to, or None when it is invalid, expired or for an old address."""
    if not token or len(token) > 512:
        return None
    try:
        value = signing.TimestampSigner(salt=TOKEN_SALT).unsign_object(token, max_age=TOKEN_MAX_AGE)
    except (signing.BadSignature, ValueError, TypeError):
        return None
    if not isinstance(value, dict):
        return None
    user = get_user_model().objects.filter(pk=value.get("u"), is_active=True).first()
    if user is None or (user.email or "").lower() != value.get("e"):
        return None
    return user


def is_email_verified(user) -> bool:
    record = EmailVerification.objects.filter(user=user).select_related("user").first()
    return bool(record and record.is_verified)


def mark_verified(user) -> EmailVerification:
    """Idempotent: keeps the first verification time for the current address."""
    with transaction.atomic():
        record, _ = EmailVerification.objects.select_for_update().get_or_create(user=user, defaults={"email": user.email})
        if not record.is_verified:
            record.email = user.email
            record.verified_at = timezone.now()
            record.save(update_fields=["email", "verified_at", "updated_at"])
    return record
