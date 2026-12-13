import uuid

from django.conf import settings
from django.db import models


class Merchant(models.Model):
    class Status(models.TextChoices):
        ONBOARDING = "onboarding", "Onboarding"
        ACTIVE = "active", "Active"
        SUSPENDED = "suspended", "Suspended"
        CLOSED = "closed", "Closed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=120)
    business_type = models.CharField(max_length=60, blank=True, default="")
    phone = models.CharField(max_length=40, blank=True, default="")
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.ONBOARDING)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["created_at", "id"]

    def __str__(self) -> str:
        return self.name


class MerchantMember(models.Model):
    class Role(models.TextChoices):
        OWNER = "owner", "Owner"
        ADMIN = "admin", "Admin"
        DEVELOPER = "developer", "Developer"
        MANAGER = "manager", "Manager"
        ANALYST = "analyst", "Analyst"

    merchant = models.ForeignKey(Merchant, on_delete=models.CASCADE, related_name="memberships")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="merchant_memberships")
    role = models.CharField(max_length=16, choices=Role.choices, default=Role.OWNER)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]
        constraints = [models.UniqueConstraint(fields=["merchant", "user"], name="merchant_user_membership_unique")]
        indexes = [models.Index(fields=["user", "is_active"], name="member_user_active_idx")]

    def __str__(self) -> str:
        return f"{self.user_id} · {self.merchant_id} · {self.role}"


class EmailVerification(models.Model):
    """Whether a user has confirmed their sign-up email address.

    Verification is soft: signing in works without it. ``email`` records the
    address the row belongs to, so a later email change reads as unverified.
    """

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, primary_key=True, related_name="email_verification")
    email = models.EmailField(max_length=254)
    lang = models.CharField(max_length=2, default="fr")
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"{self.email} · {'verified' if self.verified_at else 'unverified'}"

    @property
    def is_verified(self) -> bool:
        return self.verified_at is not None and self.email.lower() == (self.user.email or "").lower()
