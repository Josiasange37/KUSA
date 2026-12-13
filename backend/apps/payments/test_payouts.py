"""GET /api/v1/applications/{id}/payouts — read-only payouts for the merchant dashboard."""

import uuid
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.test import Client, TestCase
from django.utils import timezone

from apps.accounts.models import Merchant, MerchantMember
from apps.applications.models import Application
from apps.payments.models import Payout

ORIGIN = "http://localhost:3000"
User = get_user_model()


def merchant_with_app(email: str, name: str, role=MerchantMember.Role.OWNER):
    user = User.objects.create_user(username=email, email=email, password="kusa-Secret-2026")
    merchant = Merchant.objects.create(name=name)
    MerchantMember.objects.create(merchant=merchant, user=user, role=role)
    application = Application.objects.create(merchant=merchant, name=f"{name} web", created_by=user)
    return user, application


class PayoutListTests(TestCase):
    def setUp(self):
        self.user, self.app = merchant_with_app("awa@example.cm", "Awa Couture")
        self.client = Client(HTTP_ORIGIN=ORIGIN)
        self.client.force_login(self.user)

    def url(self, application_id=None, query=""):
        return f"/api/v1/applications/{application_id or self.app.id}/payouts{query}"

    def payout(self, application=None, *, age_days=0, **fields):
        payout = Payout.objects.create(application=application or self.app, net_amount_xaf=fields.pop("net_amount_xaf", 50_000), **fields)
        if age_days:
            Payout.objects.filter(pk=payout.pk).update(created_at=timezone.now() - timedelta(days=age_days))
            payout.refresh_from_db()
        return payout

    def test_empty_list(self):
        response = self.client.get(self.url())
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"data": [], "meta": {"limit": 100, "offset": 0, "count": 0}})

    def test_lists_payouts_newest_first_with_all_fields(self):
        paid_at = timezone.now() - timedelta(days=1)
        older = self.payout(age_days=2, status=Payout.Status.PAID, paid_at=paid_at, fee_amount_xaf=750,
                            destination_masked="MTN MoMo ••••42", payment_count=12)
        newer = self.payout(status=Payout.Status.PENDING, scheduled_at=timezone.now() + timedelta(hours=8))

        body = self.client.get(self.url()).json()
        self.assertEqual([item["id"] for item in body["data"]], [str(newer.id), str(older.id)])
        self.assertEqual(body["meta"]["count"], 2)
        first, second = body["data"]
        self.assertEqual(first["status"], "pending")
        self.assertIsNone(first["destination_masked"])
        self.assertIsNone(first["paid_at"])
        self.assertIsNotNone(first["scheduled_at"])
        self.assertEqual(second, {
            "id": str(older.id),
            "net_amount_xaf": 50_000,
            "fee_amount_xaf": 750,
            "currency": "XAF",
            "status": "paid",
            "destination_masked": "MTN MoMo ••••42",
            "payment_count": 12,
            "scheduled_at": None,
            "paid_at": second["paid_at"],
            "created_at": second["created_at"],
            "updated_at": second["updated_at"],
        })
        self.assertIsNotNone(second["paid_at"])

    def test_days_window_and_limit(self):
        self.payout(age_days=10)
        self.payout(age_days=40)
        self.payout(age_days=100)
        self.assertEqual(self.client.get(self.url()).json()["meta"]["count"], 2)  # default 90 days
        self.assertEqual(self.client.get(self.url(query="?days=30")).json()["meta"]["count"], 1)
        self.assertEqual(self.client.get(self.url(query="?days=366")).json()["meta"]["count"], 3)

        limited = self.client.get(self.url(query="?days=366&limit=2")).json()
        self.assertEqual(len(limited["data"]), 2)
        self.assertEqual(limited["meta"], {"limit": 2, "offset": 0, "count": 3})

    def test_days_and_limit_validation(self):
        for query in ("?days=0", "?days=367", "?limit=0", "?limit=501", "?days=-5"):
            with self.subTest(query=query):
                response = self.client.get(self.url(query=query))
                self.assertEqual(response.status_code, 422)
                self.assertEqual(response.json()["error"]["code"], "validation_error")
        self.assertEqual(self.client.get(self.url(query="?days=abc")).status_code, 422)

    def test_other_merchant_gets_404_and_sees_nothing(self):
        self.payout()
        other_user, other_app = merchant_with_app("binta@example.cm", "Binta Market")
        self.payout(other_app, net_amount_xaf=99_000)

        intruder = Client(HTTP_ORIGIN=ORIGIN)
        intruder.force_login(other_user)
        response = intruder.get(self.url())
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["error"]["code"], "not_found")

        own = intruder.get(self.url(other_app.id)).json()
        self.assertEqual([item["net_amount_xaf"] for item in own["data"]], [99_000])

    def test_any_active_member_can_read_but_inactive_cannot(self):
        analyst = User.objects.create_user(username="analyst@example.cm", email="analyst@example.cm", password="kusa-Secret-2026")
        membership = MerchantMember.objects.create(merchant=self.app.merchant, user=analyst, role=MerchantMember.Role.ANALYST)
        client = Client(HTTP_ORIGIN=ORIGIN)
        client.force_login(analyst)
        self.assertEqual(client.get(self.url()).status_code, 200)
        membership.is_active = False
        membership.save(update_fields=["is_active"])
        self.assertEqual(client.get(self.url()).status_code, 404)

    def test_unknown_application_is_404_and_anonymous_is_401(self):
        self.assertEqual(self.client.get(self.url(uuid.uuid4())).status_code, 404)
        self.assertEqual(Client().get(self.url()).status_code, 401)

    def test_constraints(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            Payout.objects.create(application=self.app, net_amount_xaf=1_000, currency="EUR")
        with self.assertRaises(IntegrityError), transaction.atomic():
            Payout.objects.create(application=self.app, net_amount_xaf=1_000, status=Payout.Status.PAID)
