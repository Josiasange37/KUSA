"""Unauthenticated routes read by the customer-facing payment link page."""

import re

from django.http import HttpRequest
from django.utils import timezone
from ninja import Router

from apps.accounts.models import Merchant
from apps.applications.models import Application
from apps.payments.models import PaymentLink
from apps.payments.schemas import PublicPaymentLinkResponse
from config.errors import APIError

router = Router(auth=None, tags=["public"])

PUBLIC_ID_RE = re.compile(r"[A-Za-z0-9_-]{16,64}")
HIDDEN_MERCHANT_STATUSES = (Merchant.Status.SUSPENDED, Merchant.Status.CLOSED)


@router.get("/payment-links/{public_id}", response=PublicPaymentLinkResponse)
def get_public_payment_link(request: HttpRequest, public_id: str):
    not_found = APIError(404, "not_found", "Payment link not found.")
    if not PUBLIC_ID_RE.fullmatch(public_id):
        raise not_found
    link = (
        PaymentLink.objects.select_related("application__merchant")
        .filter(public_id=public_id, application__status=Application.Status.ACTIVE)
        .exclude(application__merchant__status__in=HIDDEN_MERCHANT_STATUSES)
        .first()
    )
    if link is None:
        raise not_found
    status = link.status
    if status == PaymentLink.Status.ACTIVE and link.expires_at and link.expires_at <= timezone.now():
        status = PaymentLink.Status.EXPIRED
    return {
        "data": {
            "public_id": link.public_id,
            "label": link.label,
            "amount_xaf": link.amount_xaf,
            "currency": link.currency,
            "status": status,
            "merchant_name": link.application.merchant.name,
            "payment_processing_enabled": False,
        }
    }
