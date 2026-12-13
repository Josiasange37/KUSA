import uuid

from django.conf import settings
from django.db import models
from django.db.models.functions import Lower

from apps.accounts.models import Merchant


class Application(models.Model):
    class Platform(models.TextChoices):
        WEBSITE = "website", "Website"
        MOBILE = "mobile", "Mobile"
        POS = "pos", "POS"
        OTHER = "other", "Other"

    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        SUSPENDED = "suspended", "Suspended"
        ARCHIVED = "archived", "Archived"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    merchant = models.ForeignKey(Merchant, on_delete=models.PROTECT, related_name="applications")
    name = models.CharField(max_length=80)
    description = models.CharField(max_length=240, blank=True, default="")
    platform = models.CharField(max_length=16, choices=Platform.choices, default=Platform.WEBSITE)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.ACTIVE)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="created_applications")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["created_at", "id"]
        constraints = [
            models.UniqueConstraint(Lower("name"), "merchant", name="application_merchant_name_ci_unique"),
        ]
        indexes = [models.Index(fields=["merchant", "created_at"], name="app_merchant_created_idx")]

    def __str__(self) -> str:
        return f"{self.name} ({self.merchant_id})"


class APIKey(models.Model):
    class Environment(models.TextChoices):
        TEST = "test", "Test"
        LIVE = "live", "Live"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    application = models.ForeignKey(Application, on_delete=models.CASCADE, related_name="api_keys")
    label = models.CharField(max_length=80, default="Test key")
    environment = models.CharField(max_length=8, choices=Environment.choices, default=Environment.TEST)
    key_prefix = models.CharField(max_length=32, unique=True)
    secret_hash = models.CharField(max_length=64)
    scopes = models.JSONField(default=list)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="created_api_keys")
    last_used_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["application", "environment"],
                condition=models.Q(revoked_at__isnull=True),
                name="api_key_one_active_env_per_app",
            ),
        ]
        indexes = [models.Index(fields=["key_prefix", "revoked_at"], name="api_key_prefix_active_idx")]

    def __str__(self) -> str:
        return f"{self.key_prefix} · {self.application_id}"
