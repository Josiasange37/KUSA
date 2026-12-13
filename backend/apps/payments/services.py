import hashlib
import json
import os
import secrets
import uuid
from datetime import timedelta

from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.applications.models import Application
from apps.payments.models import EventOutbox, IdempotencyKey, Payment, PaymentEvent, PaymentLink
from config.errors import APIError


def create_payment_link(application: Application, user, *, label: str, amount_xaf: int | None, expires_at=None) -> PaymentLink:
    normalized_label = " ".join(label.split())
    if len(normalized_label) < 3 or len(normalized_label) > 120:
        raise APIError(422, "validation_error", "Label must contain 3 to 120 characters.", [{"field": "label", "message": "Enter a valid payment description."}])
    if expires_at is not None:
        if timezone.is_naive(expires_at):
            raise APIError(422, "validation_error", "Expiry must include a timezone.", [{"field": "expires_at", "message": "Send an ISO 8601 timestamp with a timezone."}])
        if expires_at <= timezone.now():
            raise APIError(422, "validation_error", "Expiry must be in the future.", [{"field": "expires_at", "message": "Choose a future date."}])
    return PaymentLink.objects.create(
        application=application,
        public_id=secrets.token_urlsafe(24),
        label=normalized_label,
        amount_xaf=amount_xaf,
        expires_at=expires_at,
        created_by=user,
    )


def _payment_data_hash(payload: dict) -> str:
    canonical = json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False, default=str)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _create_event(payment: Payment) -> PaymentEvent:
    event = PaymentEvent.objects.create(
        application=payment.application,
        payment=payment,
        event_type=f"payment.{payment.status}",
        to_status=payment.status,
        details={"source": payment.source},
    )
    EventOutbox.objects.create(
        application=payment.application,
        payment_event=event,
        event_type=event.event_type,
        payload={
            "event": event.event_type,
            "data": {
                "id": str(payment.id),
                "reference": payment.reference,
                "status": payment.status,
                "amount_xaf": payment.amount_xaf,
                "currency": payment.currency,
                "channel": payment.channel,
            },
        },
    )
    return event


def create_payment_intent(application: Application, *, idempotency_key: str, payload: dict) -> tuple[Payment, bool]:
    if not idempotency_key or len(idempotency_key) < 8 or len(idempotency_key) > 160:
        raise APIError(422, "validation_error", "Idempotency-Key must contain 8 to 160 characters.", [{"field": "Idempotency-Key", "message": "Provide a stable request key."}])
    request_hash = _payment_data_hash(payload)
    with transaction.atomic():
        IdempotencyKey.objects.filter(
            application=application,
            key=idempotency_key,
            expires_at__lte=timezone.now(),
        ).delete()
        try:
            with transaction.atomic():
                idempotency = IdempotencyKey.objects.create(
                    application=application,
                    key=idempotency_key,
                    request_hash=request_hash,
                    expires_at=timezone.now() + timedelta(days=1),
                )
        except IntegrityError:
            idempotency = (
                IdempotencyKey.objects.select_for_update()
                .filter(application=application, key=idempotency_key)
                .first()
            )
            if idempotency is None:
                raise APIError(503, "idempotency_retry", "Retry this request with the same Idempotency-Key.")
            if idempotency.request_hash != request_hash:
                raise APIError(409, "idempotency_conflict", "This Idempotency-Key was already used with a different request.")
            if idempotency.payment_id:
                return idempotency.payment, False
            raise APIError(409, "request_in_progress", "A request with this Idempotency-Key is already being processed.")

        link = None
        link_id = payload.get("payment_link_id")
        if link_id:
            link = PaymentLink.objects.filter(pk=link_id, application=application).first()
            if link is None:
                raise APIError(404, "not_found", "Payment link not found in this application.")
            if link.status != PaymentLink.Status.ACTIVE or (link.expires_at and link.expires_at <= timezone.now()):
                raise APIError(409, "payment_link_inactive", "This payment link is not active.")
            if link.amount_xaf is not None and link.amount_xaf != payload["amount_xaf"]:
                raise APIError(422, "amount_mismatch", "The amount does not match this payment link.")

        payment = Payment.objects.create(
            application=application,
            payment_link=link,
            reference=f"pay_{uuid.uuid4().hex}",
            amount_xaf=payload["amount_xaf"],
            channel=payload["channel"],
            source=Payment.Source.PAYMENT_LINK if link else Payment.Source.API,
            description=payload.get("description", "").strip()[:240],
            customer_phone=payload.get("customer_phone"),
            status=Payment.Status.PENDING,
        )
        _create_event(payment)
        idempotency.payment = payment
        idempotency.save(update_fields=["payment"])
    return payment, True


def payment_link_public_url(public_id: str) -> str:
    base_url = os.getenv("PUBLIC_PAYMENT_BASE_URL", "https://pay.kusa.africa/l").rstrip("/")
    return f"{base_url}/{public_id}"
