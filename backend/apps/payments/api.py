from uuid import UUID

from django.http import HttpRequest
from django.utils import timezone
from ninja import Router

from apps.applications.auth import application_key_auth
from apps.applications.models import APIKey
from apps.payments.models import Payment, PaymentLink
from apps.payments.schemas import (
    CreatePaymentIn,
    CreatePaymentLinkIn,
    CreatePaymentOut,
    PaymentLinkListOut,
    PaymentLinkOut,
    PaymentLinkStatusIn,
    PaymentListOut,
    PaymentOut,
)
from apps.payments.serializers import payment_data, payment_link_data, with_link_totals
from apps.payments.services import create_payment_intent, create_payment_link
from config.errors import APIError

router = Router(auth=application_key_auth, tags=["integration API"])


def require_scope(api_key: APIKey, scope: str) -> None:
    if scope not in api_key.scopes:
        raise APIError(403, "insufficient_scope", f"This API key requires the {scope} scope.")


@router.post("/payments", response={200: CreatePaymentOut, 201: CreatePaymentOut})
def create_payment(request: HttpRequest, payload: CreatePaymentIn):
    api_key: APIKey = request.auth
    require_scope(api_key, "payments:write")
    idempotency_key = request.headers.get("Idempotency-Key", "")
    data = payload.model_dump()
    if data.get("description") and len(data["description"]) > 240:
        raise APIError(422, "validation_error", "Description must be at most 240 characters.", [{"field": "description", "message": "Shorten the description."}])
    if data.get("customer_phone") and len(data["customer_phone"]) > 40:
        raise APIError(422, "validation_error", "Customer phone must be at most 40 characters.", [{"field": "customer_phone", "message": "Enter a shorter phone number."}])

    payment, created = create_payment_intent(api_key.application, idempotency_key=idempotency_key, payload=data)
    response = {"data": payment_data(payment), "payment_processing_enabled": False}
    return (201 if created else 200), response


@router.get("/payments", response=PaymentListOut)
def list_payments(
    request: HttpRequest,
    limit: int = 50,
    offset: int = 0,
    status: str | None = None,
):
    api_key: APIKey = request.auth
    require_scope(api_key, "payments:read")
    if limit < 1 or limit > 100 or offset < 0:
        raise APIError(422, "validation_error", "limit must be 1 to 100 and offset cannot be negative.")

    payments = Payment.objects.filter(application=api_key.application)
    if status:
        if status not in Payment.Status.values:
            raise APIError(422, "validation_error", "Unknown payment status.", [{"field": "status", "message": "Choose a supported payment status."}])
        payments = payments.filter(status=status)
    total = payments.count()
    page = payments.order_by("-created_at", "-id")[offset:offset + limit]
    return {"data": [payment_data(payment) for payment in page], "meta": {"limit": limit, "offset": offset, "count": total}}


@router.get("/payments/{payment_id}", response=PaymentOut)
def get_payment(request: HttpRequest, payment_id: UUID):
    api_key: APIKey = request.auth
    require_scope(api_key, "payments:read")
    payment = Payment.objects.filter(application=api_key.application, pk=payment_id).first()
    if payment is None:
        raise APIError(404, "not_found", "Payment not found.")
    return payment_data(payment)


@router.post("/payment-links", response={201: PaymentLinkOut})
def create_link(request: HttpRequest, payload: CreatePaymentLinkIn):
    api_key: APIKey = request.auth
    require_scope(api_key, "payment_links:write")
    link = create_payment_link(
        api_key.application,
        None,
        label=payload.label,
        amount_xaf=payload.amount_xaf,
        expires_at=payload.expires_at,
    )
    return 201, payment_link_data(link)


@router.get("/payment-links", response=PaymentLinkListOut)
def list_links(request: HttpRequest, limit: int = 50, offset: int = 0):
    api_key: APIKey = request.auth
    require_scope(api_key, "payment_links:read")
    if limit < 1 or limit > 100 or offset < 0:
        raise APIError(422, "validation_error", "limit must be 1 to 100 and offset cannot be negative.")

    links = with_link_totals(PaymentLink.objects.filter(application=api_key.application)).order_by("-created_at", "-id")
    total = links.count()
    page = links[offset:offset + limit]
    items = [payment_link_data(link) for link in page]
    return {"data": items, "meta": {"limit": limit, "offset": offset, "count": total}}


@router.get("/payment-links/{link_id}", response=PaymentLinkOut)
def get_link(request: HttpRequest, link_id: UUID):
    api_key: APIKey = request.auth
    require_scope(api_key, "payment_links:read")
    link = with_link_totals(PaymentLink.objects.filter(application=api_key.application, pk=link_id)).first()
    if link is None:
        raise APIError(404, "not_found", "Payment link not found.")
    return payment_link_data(link)


@router.patch("/payment-links/{link_id}", response=PaymentLinkOut)
def update_link(request: HttpRequest, link_id: UUID, payload: PaymentLinkStatusIn):
    api_key: APIKey = request.auth
    require_scope(api_key, "payment_links:write")
    link = PaymentLink.objects.filter(application=api_key.application, pk=link_id).first()
    if link is None:
        raise APIError(404, "not_found", "Payment link not found.")
    if payload.status == PaymentLink.Status.ACTIVE and link.expires_at and link.expires_at <= timezone.now():
        raise APIError(409, "payment_link_expired", "An expired payment link cannot be reactivated.")
    link.status = payload.status
    link.save(update_fields=["status", "updated_at"])
    return payment_link_data(link)
