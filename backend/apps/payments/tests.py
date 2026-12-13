import secrets
from datetime import timedelta

from django.test import Client
from django.utils import timezone

from apps.accounts.models import Merchant, MerchantMember
from apps.applications.models import Application
from apps.payments.models import EventOutbox, IdempotencyKey, Payment, PaymentEvent, PaymentLink
from apps.payments.tasks import purge_expired_idempotency_keys
from config.testing import APITestCase, make_application, make_member

PAYMENT = {"amount_xaf": 5000, "channel": "mtn_momo", "description": "Commande 42"}


def make_link(application, *, amount_xaf=5000, status=PaymentLink.Status.ACTIVE, expires_at=None, label="Commande WhatsApp"):
    return PaymentLink.objects.create(
        application=application,
        public_id=secrets.token_urlsafe(24),
        label=label,
        amount_xaf=amount_xaf,
        status=status,
        expires_at=expires_at,
    )


class IntegrationAPITests(APITestCase):
    """Routes authenticated by an application's API key."""

    def setUp(self):
        super().setUp()
        self.user, self.merchant = make_member("owner@example.cm")
        self.application, self.key, self.secret = make_application(self.merchant, self.user)
        self.api = Client()

    def call(self, method, path, data=None, secret=None, **extra):
        extra.setdefault("HTTP_AUTHORIZATION", f"Bearer {secret or self.secret}")
        if method == "get":
            return self.get(path, client=self.api, **extra)
        return getattr(self, method)(path, data, client=self.api, **extra)

    def create_payment(self, body=None, key="order-0001-abcdef", **extra):
        return self.call("post", "/api/v1/payments", body or PAYMENT, HTTP_IDEMPOTENCY_KEY=key, **extra)

    def test_create_payment_records_event_and_outbox(self):
        response = self.create_payment()

        self.assertEqual(response.status_code, 201, response.content)
        body = response.json()
        self.assertEqual(body["data"]["status"], "pending")
        self.assertEqual(body["data"]["source"], "api")
        self.assertFalse(body["payment_processing_enabled"])
        payment = Payment.objects.get()
        self.assertEqual(payment.application, self.application)
        self.assertEqual(PaymentEvent.objects.get().event_type, "payment.pending")
        self.assertEqual(EventOutbox.objects.get().payload["data"]["id"], str(payment.pk))

    def test_same_key_and_body_returns_the_same_payment(self):
        first = self.create_payment()
        second = self.create_payment()

        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(second.json()["data"]["id"], first.json()["data"]["id"])
        self.assertEqual(Payment.objects.count(), 1)
        self.assertEqual(PaymentEvent.objects.count(), 1)

    def test_same_key_with_another_body_is_409(self):
        self.create_payment()

        response = self.create_payment({**PAYMENT, "amount_xaf": 6000})

        self.assertError(response, 409, "idempotency_conflict")
        self.assertEqual(Payment.objects.count(), 1)

    def test_idempotency_key_is_required(self):
        response = self.call("post", "/api/v1/payments", PAYMENT)

        self.assertError(response, 422, "validation_error")
        self.assertFalse(Payment.objects.exists())

    def test_body_validation(self):
        response = self.create_payment({"amount_xaf": 50, "channel": "cash"})

        self.assertError(response, 422, "validation_error")
        fields = {item["field"] for item in response.json()["error"]["details"]}
        self.assertTrue({"amount_xaf", "channel"} <= fields, fields)

    def test_link_amount_mismatch_is_422_and_leaves_the_key_reusable(self):
        link = make_link(self.application, amount_xaf=5000)
        body = {**PAYMENT, "amount_xaf": 4000, "payment_link_id": str(link.pk)}

        self.assertError(self.create_payment(body), 422, "amount_mismatch")
        self.assertFalse(Payment.objects.exists())
        self.assertFalse(IdempotencyKey.objects.exists())

        retry = self.create_payment({**body, "amount_xaf": 5000})
        self.assertEqual(retry.status_code, 201, retry.content)
        self.assertEqual(retry.json()["data"]["payment_link_id"], str(link.pk))
        self.assertEqual(retry.json()["data"]["source"], "payment_link")

    def test_inactive_or_expired_link_is_409(self):
        disabled = make_link(self.application, status=PaymentLink.Status.DISABLED)
        expired = make_link(self.application, expires_at=timezone.now() - timedelta(minutes=1))

        for index, link in enumerate((disabled, expired)):
            with self.subTest(link=link.status):
                response = self.create_payment({**PAYMENT, "payment_link_id": str(link.pk)}, key=f"order-inactive-{index}")
                self.assertError(response, 409, "payment_link_inactive")
        self.assertFalse(Payment.objects.exists())

    def test_wrong_missing_or_revoked_key_is_401(self):
        self.assertError(self.create_payment(secret=self.secret[:-2] + "zz"), 401, "unauthorized")
        self.assertError(self.create_payment(secret="kusa_test_notarealkey_xxxxxxxx"), 401, "unauthorized")
        self.assertError(self.api.get("/api/v1/payments"), 401, "unauthorized")

        self.key.revoked_at = timezone.now()
        self.key.save(update_fields=["revoked_at"])
        self.assertError(self.create_payment(), 401, "unauthorized")
        self.assertFalse(Payment.objects.exists())

    def test_suspended_application_key_is_401(self):
        Application.objects.filter(pk=self.application.pk).update(status=Application.Status.SUSPENDED)

        self.assertError(self.call("get", "/api/v1/payments"), 401, "unauthorized")

    def test_reads_and_writes_are_scoped_to_the_keys_application(self):
        other_app, _, other_secret = make_application(self.merchant, self.user, name="Caisse")
        mine = self.create_payment().json()["data"]["id"]
        other_link = make_link(other_app)
        theirs = self.create_payment(secret=other_secret, key="order-other-app-1").json()["data"]["id"]

        listed = self.call("get", "/api/v1/payments").json()
        self.assertEqual([item["id"] for item in listed["data"]], [mine])
        self.assertEqual(listed["meta"]["count"], 1)
        self.assertError(self.call("get", f"/api/v1/payments/{theirs}"), 404, "not_found")
        self.assertError(self.call("get", f"/api/v1/payment-links/{other_link.pk}"), 404, "not_found")
        self.assertError(
            self.create_payment({**PAYMENT, "payment_link_id": str(other_link.pk)}, key="order-cross-app-1"),
            404,
            "not_found",
        )
        # The same idempotency key in another application is independent.
        self.assertEqual(self.create_payment(secret=other_secret).status_code, 201)

    def test_payment_links(self):
        created = self.call("post", "/api/v1/payment-links", {"label": "Pagne wax", "amount_xaf": 12000})
        self.assertEqual(created.status_code, 201, created.content)
        link_id = created.json()["id"]

        self.assertEqual(self.call("get", "/api/v1/payment-links").json()["meta"]["count"], 1)
        patched = self.call("patch", f"/api/v1/payment-links/{link_id}", {"status": "disabled"})
        self.assertEqual(patched.status_code, 200)
        self.assertEqual(patched.json()["status"], "disabled")

    def test_expired_link_cannot_be_reactivated(self):
        link = make_link(self.application, status=PaymentLink.Status.DISABLED, expires_at=timezone.now() - timedelta(hours=1))

        self.assertError(self.call("patch", f"/api/v1/payment-links/{link.pk}", {"status": "active"}), 409, "payment_link_expired")


class MerchantDashboardTests(APITestCase):
    """Session routes under /applications/{id} used by the dashboard."""

    def setUp(self):
        super().setUp()
        self.owner, self.merchant = make_member("owner@example.cm")
        self.application, _, _ = make_application(self.merchant, self.owner)
        self.client.force_login(self.owner)
        self.base = f"/api/v1/applications/{self.application.pk}"

    def test_payments_include_their_events(self):
        payment = Payment.objects.create(application=self.application, reference="pay_test_1", amount_xaf=2500, channel="orange_money")
        PaymentEvent.objects.create(application=self.application, payment=payment, event_type="payment.pending", to_status="pending")
        other_app, _, _ = make_application(self.merchant, self.owner, name="Caisse")
        Payment.objects.create(application=other_app, reference="pay_test_2", amount_xaf=2500, channel="card")

        response = self.get(f"{self.base}/payments")

        self.assertEqual(response.status_code, 200, response.content)
        data = response.json()["data"]
        self.assertEqual([item["id"] for item in data], [str(payment.pk)])
        self.assertEqual(data[0]["events"][0]["event_type"], "payment.pending")
        self.assertIsNone(data[0]["events"][0]["from_status"])
        self.assertError(self.get(f"{self.base}/payments?days=0"), 422, "validation_error")

    def test_create_and_patch_links(self):
        created = self.post(f"{self.base}/payment-links", {"label": "Commande  WhatsApp", "amount_xaf": 2500})
        self.assertEqual(created.status_code, 201, created.content)
        link = created.json()["data"]
        self.assertEqual(link["label"], "Commande WhatsApp")
        self.assertTrue(link["url"].endswith(link["public_id"]))
        self.assertEqual(PaymentLink.objects.get().created_by, self.owner)

        patched = self.patch(f"{self.base}/payment-links/{link['id']}", {"status": "disabled"})
        self.assertEqual(patched.status_code, 200, patched.content)
        self.assertEqual(patched.json()["data"]["status"], "disabled")

        listed = self.get(f"{self.base}/payment-links")
        self.assertEqual(listed.json()["meta"]["count"], 1)

    def test_link_validation(self):
        self.assertError(self.post(f"{self.base}/payment-links", {"label": "ab"}), 422, "validation_error")
        past = (timezone.now() - timedelta(days=1)).isoformat()
        self.assertError(self.post(f"{self.base}/payment-links", {"label": "Commande", "expires_at": past}), 422, "validation_error")
        self.assertError(self.post(f"{self.base}/payment-links", {"label": "Commande", "amount_xaf": 99}), 422, "validation_error")
        self.assertFalse(PaymentLink.objects.exists())

    def test_analyst_reads_but_cannot_write_links(self):
        analyst, _ = make_member("analyst@example.cm", role=MerchantMember.Role.ANALYST, merchant=self.merchant)
        link = make_link(self.application)
        client = Client()
        client.force_login(analyst)

        self.assertEqual(self.get(f"{self.base}/payment-links", client=client).status_code, 200)
        self.assertEqual(self.get(f"{self.base}/payments", client=client).status_code, 200)
        self.assertError(self.post(f"{self.base}/payment-links", {"label": "Commande"}, client=client), 403, "forbidden")
        self.assertError(self.patch(f"{self.base}/payment-links/{link.pk}", {"status": "disabled"}, client=client), 403, "forbidden")
        link.refresh_from_db()
        self.assertEqual(link.status, PaymentLink.Status.ACTIVE)

    def test_manager_can_write_links(self):
        manager, _ = make_member("manager@example.cm", role=MerchantMember.Role.MANAGER, merchant=self.merchant)
        client = Client()
        client.force_login(manager)

        self.assertEqual(self.post(f"{self.base}/payment-links", {"label": "Commande"}, client=client).status_code, 201)

    def test_other_merchant_gets_404(self):
        outsider, _ = make_member("outsider@example.cm")
        link = make_link(self.application)
        client = Client()
        client.force_login(outsider)

        self.assertError(self.get(f"{self.base}/payments", client=client), 404, "not_found")
        self.assertError(self.get(f"{self.base}/payment-links", client=client), 404, "not_found")
        self.assertError(self.post(f"{self.base}/payment-links", {"label": "Commande"}, client=client), 404, "not_found")
        self.assertError(self.patch(f"{self.base}/payment-links/{link.pk}", {"status": "disabled"}, client=client), 404, "not_found")

    def test_inactive_application_refuses_new_links(self):
        Application.objects.filter(pk=self.application.pk).update(status=Application.Status.SUSPENDED)

        self.assertError(self.post(f"{self.base}/payment-links", {"label": "Commande"}), 409, "application_inactive")

    def test_signed_out_is_401(self):
        self.assertError(self.get(f"{self.base}/payments", client=Client()), 401, "unauthorized")


class PublicPaymentLinkTests(APITestCase):
    def setUp(self):
        super().setUp()
        owner, self.merchant = make_member("owner@example.cm")
        self.application, _, _ = make_application(self.merchant, owner)
        self.link = make_link(self.application, amount_xaf=7500, label="Pagne wax")

    def fetch(self, public_id):
        return Client().get(f"/api/v1/public/payment-links/{public_id}")

    def test_active_link(self):
        response = self.fetch(self.link.public_id)

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(
            response.json()["data"],
            {
                "public_id": self.link.public_id,
                "label": "Pagne wax",
                "amount_xaf": 7500,
                "currency": "XAF",
                "status": "active",
                "merchant_name": self.merchant.name,
                "payment_processing_enabled": False,
            },
        )

    def test_unknown_or_malformed_id_is_404(self):
        for public_id in ("A" * 32, "short", "bad%20id%20with%20spaces%21", "x" * 65):
            with self.subTest(public_id=public_id):
                self.assertError(self.fetch(public_id), 404, "not_found")

    def test_suspended_or_closed_merchant_is_404(self):
        for status in (Merchant.Status.SUSPENDED, Merchant.Status.CLOSED):
            with self.subTest(status=status):
                Merchant.objects.filter(pk=self.merchant.pk).update(status=status)
                self.assertError(self.fetch(self.link.public_id), 404, "not_found")

    def test_inactive_application_is_404(self):
        Application.objects.filter(pk=self.application.pk).update(status=Application.Status.ARCHIVED)

        self.assertError(self.fetch(self.link.public_id), 404, "not_found")

    def test_past_expiry_reads_as_expired(self):
        PaymentLink.objects.filter(pk=self.link.pk).update(expires_at=timezone.now() - timedelta(minutes=5))

        self.assertEqual(self.fetch(self.link.public_id).json()["data"]["status"], "expired")

    def test_disabled_link_reads_as_disabled(self):
        PaymentLink.objects.filter(pk=self.link.pk).update(status=PaymentLink.Status.DISABLED)

        self.assertEqual(self.fetch(self.link.public_id).json()["data"]["status"], "disabled")


class PurgeIdempotencyKeysTests(APITestCase):
    def test_deletes_only_expired_rows(self):
        owner, merchant = make_member("owner@example.cm")
        application, _, _ = make_application(merchant, owner)
        now = timezone.now()
        expired = IdempotencyKey.objects.create(application=application, key="old-key-0001", request_hash="a" * 64, expires_at=now - timedelta(minutes=1))
        live = IdempotencyKey.objects.create(application=application, key="new-key-0001", request_hash="b" * 64, expires_at=now + timedelta(hours=1))

        deleted = purge_expired_idempotency_keys.delay().get()

        self.assertEqual(deleted, 1)
        self.assertFalse(IdempotencyKey.objects.filter(pk=expired.pk).exists())
        self.assertTrue(IdempotencyKey.objects.filter(pk=live.pk).exists())
