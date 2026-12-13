import uuid

from django.conf import settings
from django.db import models

from apps.applications.models import Application


class PaymentLink(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        DISABLED = "disabled", "Disabled"
        EXPIRED = "expired", "Expired"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    application = models.ForeignKey(Application, on_delete=models.PROTECT, related_name="payment_links")
    public_id = models.CharField(max_length=64, unique=True)
    label = models.CharField(max_length=120)
    amount_xaf = models.PositiveBigIntegerField(null=True, blank=True)
    currency = models.CharField(max_length=3, default="XAF")
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.ACTIVE)
    expires_at = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="created_payment_links")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at", "id"]
        indexes = [models.Index(fields=["application", "created_at"], name="payment_link_app_created_idx")]
        constraints = [
            models.CheckConstraint(condition=models.Q(amount_xaf__isnull=True) | models.Q(amount_xaf__gte=100), name="payment_link_amount_minimum"),
            models.CheckConstraint(condition=models.Q(currency="XAF"), name="payment_link_currency_xaf"),
        ]

    def __str__(self) -> str:
        return f"{self.label} ({self.application_id})"


class Payment(models.Model):
    class Channel(models.TextChoices):
        ORANGE_MONEY = "orange_money", "Orange Money"
        MTN_MOMO = "mtn_momo", "MTN MoMo"
        CARD = "card", "Card"
        PAYPAL = "paypal", "PayPal"

    class Source(models.TextChoices):
        API = "api", "API"
        PAYMENT_LINK = "payment_link", "Payment link"
        CHECKOUT = "checkout", "Checkout"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        SUCCESS = "success", "Success"
        FAILED = "failed", "Failed"
        CANCELLED = "cancelled", "Cancelled"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    application = models.ForeignKey(Application, on_delete=models.PROTECT, related_name="payments")
    payment_link = models.ForeignKey(PaymentLink, null=True, blank=True, on_delete=models.PROTECT, related_name="payments")
    reference = models.CharField(max_length=120)
    amount_xaf = models.PositiveBigIntegerField()
    currency = models.CharField(max_length=3, default="XAF")
    channel = models.CharField(max_length=20, choices=Channel.choices)
    source = models.CharField(max_length=16, choices=Source.choices, default=Source.API)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.PENDING)
    description = models.CharField(max_length=240, blank=True, default="")
    customer_phone = models.CharField(max_length=40, blank=True, null=True)
    provider = models.CharField(max_length=40, blank=True, default="")
    provider_reference = models.CharField(max_length=120, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        constraints = [
            models.UniqueConstraint(fields=["application", "reference"], name="payment_app_reference_unique"),
            models.CheckConstraint(condition=models.Q(amount_xaf__gte=100), name="payment_amount_minimum"),
            models.CheckConstraint(condition=models.Q(currency="XAF"), name="payment_currency_xaf"),
        ]
        indexes = [
            models.Index(fields=["application", "created_at"], name="payment_app_created_idx"),
            models.Index(fields=["application", "status", "created_at"], name="payment_app_status_created_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.reference} ({self.application_id})"


class PaymentEvent(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    application = models.ForeignKey(Application, on_delete=models.PROTECT, related_name="payment_events")
    payment = models.ForeignKey(Payment, on_delete=models.PROTECT, related_name="events")
    event_type = models.CharField(max_length=100)
    from_status = models.CharField(max_length=12, blank=True, default="")
    to_status = models.CharField(max_length=12, blank=True, default="")
    provider_event_id = models.CharField(max_length=120, blank=True, null=True)
    details = models.JSONField(default=dict, blank=True)
    occurred_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["occurred_at", "id"]
        constraints = [
            models.UniqueConstraint(fields=["application", "provider_event_id"], name="payment_event_provider_id_unique"),
        ]
        indexes = [models.Index(fields=["application", "occurred_at"], name="payment_event_app_time_idx")]

    def __str__(self) -> str:
        return f"{self.event_type} ({self.payment_id})"


class EventOutbox(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    application = models.ForeignKey(Application, on_delete=models.PROTECT, related_name="event_outbox")
    payment_event = models.OneToOneField(PaymentEvent, on_delete=models.PROTECT, related_name="outbox_entry")
    event_type = models.CharField(max_length=100)
    payload = models.JSONField(default=dict)
    attempts = models.PositiveIntegerField(default=0)
    available_at = models.DateTimeField(auto_now_add=True)
    claimed_at = models.DateTimeField(null=True, blank=True)
    processed_at = models.DateTimeField(null=True, blank=True)
    last_error = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["available_at", "id"]
        indexes = [models.Index(fields=["processed_at", "available_at"], name="outbox_ready_idx")]


class IdempotencyKey(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    application = models.ForeignKey(Application, on_delete=models.CASCADE, related_name="idempotency_keys")
    key = models.CharField(max_length=160)
    request_hash = models.CharField(max_length=64)
    payment = models.ForeignKey(Payment, null=True, blank=True, on_delete=models.SET_NULL, related_name="idempotency_records")
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    class Meta:
        ordering = ["created_at", "id"]
        constraints = [models.UniqueConstraint(fields=["application", "key"], name="idempotency_app_key_unique")]
        indexes = [models.Index(fields=["expires_at"], name="idempotency_expiry_idx")]


class Payout(models.Model):
    """A settlement of collected funds to the merchant's payout account.

    Read-only for merchants. No money movement exists yet: operations create
    and update payouts in the Django admin.
    """

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        PROCESSING = "processing", "Processing"
        PAID = "paid", "Paid"
        FAILED = "failed", "Failed"
        CANCELLED = "cancelled", "Cancelled"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    application = models.ForeignKey(Application, on_delete=models.PROTECT, related_name="payouts")
    net_amount_xaf = models.PositiveBigIntegerField()
    fee_amount_xaf = models.PositiveBigIntegerField(default=0)
    currency = models.CharField(max_length=3, default="XAF")
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.PENDING)
    destination_masked = models.CharField(max_length=64, blank=True, default="", help_text="For display only, e.g. \"MTN MoMo ••••42\". Never store a full account number.")
    payment_count = models.PositiveIntegerField(default=0)
    scheduled_at = models.DateTimeField(null=True, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        constraints = [
            models.CheckConstraint(condition=models.Q(currency="XAF"), name="payout_currency_xaf"),
            models.CheckConstraint(
                condition=~models.Q(status="paid") | models.Q(paid_at__isnull=False),
                name="payout_paid_has_paid_at",
            ),
        ]
        indexes = [models.Index(fields=["application", "created_at"], name="payout_app_created_idx")]

    def __str__(self) -> str:
        return f"{self.net_amount_xaf} XAF · {self.status} ({self.application_id})"
