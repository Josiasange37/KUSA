import hashlib
import hmac

from django.utils import timezone
from ninja.security import HttpBearer

from apps.applications.models import APIKey

KEY_PREFIX_LENGTH = len("kusa_test_") + 12


class ApplicationKeyAuth(HttpBearer):
    def authenticate(self, request, token: str):
        if len(token) <= KEY_PREFIX_LENGTH + 1 or token[KEY_PREFIX_LENGTH] != "_":
            return None
        prefix = token[:KEY_PREFIX_LENGTH]
        if not prefix.startswith("kusa_test_"):
            return None

        key = (
            APIKey.objects.select_related("application")
            .filter(
                key_prefix=prefix,
                environment=APIKey.Environment.TEST,
                revoked_at__isnull=True,
                application__status="active",
            )
            .first()
        )
        if key is None:
            return None

        candidate_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
        if not hmac.compare_digest(candidate_hash, key.secret_hash):
            return None

        APIKey.objects.filter(pk=key.pk).update(last_used_at=timezone.now())
        return key


application_key_auth = ApplicationKeyAuth()
