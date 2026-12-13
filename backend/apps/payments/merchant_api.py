"""Session-authenticated routes used by the merchant dashboard.

The integration API in ``api.py`` resolves the application from an API key.
These routes serve a signed-in merchant user instead: the application comes
from the URL and is checked against the user's active memberships.
"""

from datetime import timedelta
from uuid import UUID

from django.db.models import Prefetch
from django.http import HttpRequest
from django.utils import timezone
from ninja import Router
from ninja.security import django_auth

from apps.accounts.models import MerchantMember
from apps.applications.models import Application
from apps.payments.models import Payment, PaymentEvent, PaymentLink, Payout
from apps.payments.schemas import (
    CreatePaymentLinkIn,
    MerchantPaymentListOut,
    PaymentLinkListOut,
    PaymentLinkResponse,
    PaymentLinkStatusIn,
    PayoutListOut,
)
from apps.payments.serializers import payment_data, payment_event_data, payment_link_data, payout_data, with_link_totals
from apps.payments.services import create_payment_link
from config.errors import APIError

router = Router(auth=django_auth, tags=["merchant dashboard"])

LINK_MANAGER_ROLES = (
    MerchantMember.Role.OWNER,
    MerchantMember.Role.ADMIN,
    MerchantMember.Role.DEVELOPER,
    MerchantMember.Role.MANAGER,
)


def application_for_member(user, application_id: UUID, *, roles=None, require_active=False) -> Application:
    memberships = MerchantMember.objects.filter(user=user, is_active=True)
    if roles is not None:
        memberships = memberships.filter(role__in=roles)
    application = Application.objects.filter(pk=application_id, merchant_id__in=memberships.values("merchant_id")).first()
    if application is None:
        if roles is not None and Application.objects.filter(
            pk=application_id,
            merchant_id__in=MerchantMember.objects.filter(user=user, is_active=True).values("merchant_id"),
        ).exists():
            raise APIError(403, "forbidden", "Your merchant role cannot manage payment links.")
        raise APIError(404, "not_found", "Application not found.")
    if require_active and application.status != Application.Status.ACTIVE:
        raise APIError(409, "application_inactive", "This application is not active.")
    return application


@router.get("/{application_id}/payments", response=MerchantPaymentListOut)
def list_application_payments(request: HttpRequest, application_id: UUID, days: int = 30, limit: int = 500):
    if not 1 <= days <= 366 or not 1 <= limit <= 1000:
        raise APIError(422, "validation_error", "days must be 1 to 366 and limit 1 to 1000.")
    application = application_for_member(request.auth, application_id)
    payments = Payment.objects.filter(application=application, created_at__gte=timezone.now() - timedelta(days=days))
    total = payments.count()
    page = payments.order_by("-created_at", "-id").prefetch_related(
        Prefetch("events", queryset=PaymentEvent.objects.order_by("occurred_at", "id"))
    )[:limit]
    return {
        "data": [
            {**payment_data(payment), "events": [payment_event_data(event) for event in payment.events.all()]}
            for payment in page
        ],
        "meta": {"limit": limit, "offset": 0, "count": total},
    }


@router.get("/{application_id}/payment-links", response=PaymentLinkListOut)
def list_application_links(request: HttpRequest, application_id: UUID, limit: int = 100, offset: int = 0):
    if limit < 1 or limit > 100 or offset < 0:
        raise APIError(422, "validation_error", "limit must be 1 to 100 and offset cannot be negative.")
    application = application_for_member(request.auth, application_id)
    links = with_link_totals(PaymentLink.objects.filter(application=application)).order_by("-created_at", "-id")
    total = links.count()
    return {
        "data": [payment_link_data(link) for link in links[offset:offset + limit]],
        "meta": {"limit": limit, "offset": offset, "count": total},
    }


@router.post("/{application_id}/payment-links", response={201: PaymentLinkResponse})
def create_application_link(request: HttpRequest, application_id: UUID, payload: CreatePaymentLinkIn):
    application = application_for_member(request.auth, application_id, roles=LINK_MANAGER_ROLES, require_active=True)
    link = create_payment_link(
        application,
        request.auth,
        label=payload.label,
        amount_xaf=payload.amount_xaf,
        expires_at=payload.expires_at,
    )
    return 201, {"data": payment_link_data(link)}


@router.patch("/{application_id}/payment-links/{link_id}", response=PaymentLinkResponse)
def update_application_link(request: HttpRequest, application_id: UUID, link_id: UUID, payload: PaymentLinkStatusIn):
    application = application_for_member(request.auth, application_id, roles=LINK_MANAGER_ROLES, require_active=True)
    link = with_link_totals(PaymentLink.objects.filter(application=application, pk=link_id)).first()
    if link is None:
        raise APIError(404, "not_found", "Payment link not found in this application.")
    if payload.status == PaymentLink.Status.ACTIVE and link.expires_at and link.expires_at <= timezone.now():
        raise APIError(409, "payment_link_expired", "An expired payment link cannot be reactivated.")
    link.status = payload.status
    link.save(update_fields=["status", "updated_at"])
    return {"data": payment_link_data(link)}


@router.get("/{application_id}/payouts", response=PayoutListOut)
def list_application_payouts(request: HttpRequest, application_id: UUID, days: int = 90, limit: int = 100):
    """Payouts created in the last ``days`` days, newest first. Any active member can read them."""
    if not 1 <= days <= 366 or not 1 <= limit <= 500:
        raise APIError(422, "validation_error", "days must be 1 to 366 and limit 1 to 500.")
    application = application_for_member(request.auth, application_id)
    payouts = Payout.objects.filter(application=application, created_at__gte=timezone.now() - timedelta(days=days))
    total = payouts.count()
    return {
        "data": [payout_data(payout) for payout in payouts.order_by("-created_at", "-id")[:limit]],
        "meta": {"limit": limit, "offset": 0, "count": total},
    }
