import hashlib
import secrets

from apps.applications.models import APIKey

DEFAULT_SCOPES = [
    "payments:read",
    "payments:write",
    "payment_links:read",
    "payment_links:write",
]


def issue_api_key(application, user, *, environment=APIKey.Environment.TEST, label="Test key"):
    prefix = f"kusa_{environment}_{secrets.token_hex(6)}"
    secret = f"{prefix}_{secrets.token_urlsafe(32)}"
    key = APIKey.objects.create(
        application=application,
        label=label,
        environment=environment,
        key_prefix=prefix,
        secret_hash=hashlib.sha256(secret.encode("utf-8")).hexdigest(),
        scopes=DEFAULT_SCOPES,
        created_by=user,
    )
    return key, secret
