from datetime import datetime
from typing import Literal
from uuid import UUID

from ninja import Schema
from pydantic import Field


class CreatePaymentIn(Schema):
    amount_xaf: int = Field(ge=100, le=1_000_000_000)
    channel: Literal["orange_money", "mtn_momo", "card", "paypal"]
    description: str = ""
    customer_phone: str | None = None
    payment_link_id: UUID | None = None


class PaymentOut(Schema):
    id: UUID
    reference: str
    payment_link_id: UUID | None
    amount_xaf: int
    currency: str
    channel: str
    source: str
    status: str
    description: str
    customer_phone: str | None
    created_at: datetime
    updated_at: datetime


class PaymentListMeta(Schema):
    limit: int
    offset: int
    count: int


class PaymentListOut(Schema):
    data: list[PaymentOut]
    meta: PaymentListMeta


class CreatePaymentOut(Schema):
    data: PaymentOut
    payment_processing_enabled: bool


class CreatePaymentLinkIn(Schema):
    label: str
    amount_xaf: int | None = Field(default=None, ge=100, le=1_000_000_000)
    expires_at: datetime | None = None


class PaymentLinkOut(Schema):
    id: UUID
    public_id: str
    url: str
    label: str
    amount_xaf: int | None
    currency: str
    status: str
    paid_count: int
    collected_amount_xaf: int
    created_at: datetime
    expires_at: datetime | None


class PaymentLinkListOut(Schema):
    data: list[PaymentLinkOut]
    meta: PaymentListMeta


class PaymentLinkStatusIn(Schema):
    status: Literal["active", "disabled"]


class PaymentEventOut(Schema):
    event_type: str
    from_status: str | None
    to_status: str | None
    occurred_at: datetime


class MerchantPaymentOut(PaymentOut):
    events: list[PaymentEventOut]


class MerchantPaymentListOut(Schema):
    data: list[MerchantPaymentOut]
    meta: PaymentListMeta


class PaymentLinkResponse(Schema):
    data: PaymentLinkOut


class PublicPaymentLinkOut(Schema):
    public_id: str
    label: str
    amount_xaf: int | None
    currency: str
    status: Literal["active", "disabled", "expired"]
    merchant_name: str
    payment_processing_enabled: bool


class PublicPaymentLinkResponse(Schema):
    data: PublicPaymentLinkOut


class PayoutOut(Schema):
    id: UUID
    net_amount_xaf: int
    fee_amount_xaf: int
    currency: str
    status: Literal["pending", "processing", "paid", "failed", "cancelled"]
    destination_masked: str | None
    payment_count: int
    scheduled_at: datetime | None
    paid_at: datetime | None
    created_at: datetime
    updated_at: datetime


class PayoutListOut(Schema):
    data: list[PayoutOut]
    meta: PaymentListMeta
