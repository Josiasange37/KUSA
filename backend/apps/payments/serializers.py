from django.db.models import Count, Q, QuerySet, Sum

from apps.payments.models import Payment, PaymentEvent, PaymentLink, Payout
from apps.payments.services import payment_link_public_url


def payment_data(payment: Payment) -> dict:
    return {
        "id": payment.id,
        "reference": payment.reference,
        "payment_link_id": payment.payment_link_id,
        "amount_xaf": payment.amount_xaf,
        "currency": payment.currency,
        "channel": payment.channel,
        "source": payment.source,
        "status": payment.status,
        "description": payment.description,
        "customer_phone": payment.customer_phone,
        "created_at": payment.created_at,
        "updated_at": payment.updated_at,
    }


def payment_event_data(event: PaymentEvent) -> dict:
    return {
        "event_type": event.event_type,
        "from_status": event.from_status or None,
        "to_status": event.to_status or None,
        "occurred_at": event.occurred_at,
    }


def with_link_totals(links: QuerySet[PaymentLink]) -> QuerySet[PaymentLink]:
    """Annotate each link with the number and sum of its successful payments."""
    return links.annotate(
        paid_count=Count("payments", filter=Q(payments__status=Payment.Status.SUCCESS), distinct=True),
        collected_amount_xaf=Sum("payments__amount_xaf", filter=Q(payments__status=Payment.Status.SUCCESS)),
    )


def payment_link_data(link: PaymentLink) -> dict:
    paid_count = getattr(link, "paid_count", None)
    collected = getattr(link, "collected_amount_xaf", None)
    if paid_count is None:
        totals = link.payments.filter(status=Payment.Status.SUCCESS).aggregate(
            paid_count=Count("id"),
            collected_amount_xaf=Sum("amount_xaf"),
        )
        paid_count = totals["paid_count"]
        collected = totals["collected_amount_xaf"]
    return {
        "id": link.id,
        "public_id": link.public_id,
        "url": payment_link_public_url(link.public_id),
        "label": link.label,
        "amount_xaf": link.amount_xaf,
        "currency": link.currency,
        "status": link.status,
        "paid_count": paid_count or 0,
        "collected_amount_xaf": collected or 0,
        "created_at": link.created_at,
        "expires_at": link.expires_at,
    }


def payout_data(payout: Payout) -> dict:
    return {
        "id": payout.id,
        "net_amount_xaf": payout.net_amount_xaf,
        "fee_amount_xaf": payout.fee_amount_xaf,
        "currency": payout.currency,
        "status": payout.status,
        "destination_masked": payout.destination_masked or None,
        "payment_count": payout.payment_count,
        "scheduled_at": payout.scheduled_at,
        "paid_at": payout.paid_at,
        "created_at": payout.created_at,
        "updated_at": payout.updated_at,
    }
