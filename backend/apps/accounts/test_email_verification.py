"""Email verification at sign-up: register, verify, resend, and the flag in auth responses."""

import re
import time
from datetime import timedelta
from unittest import mock
from urllib.parse import parse_qs, urlparse

from django.contrib.auth import get_user_model
from django.core import mail, signing
from django.core.cache import cache
from django.test import Client, TestCase, override_settings

from apps.accounts.models import EmailVerification
from apps.accounts.tasks import send_verification_email
from apps.accounts.verification import TOKEN_SALT, make_token

ORIGIN = "http://localhost:3000"
User = get_user_model()


def token_from(message) -> str:
    link = re.search(r"https?://\S+/verifier-email\?\S+", message.body).group(0)
    return parse_qs(urlparse(link).query)["token"][0]


@override_settings(FRONTEND_URL="https://kusa.example")
class EmailVerificationTests(TestCase):
    def setUp(self):
        cache.clear()  # throttle counters live in the cache
        self.client = Client(HTTP_ORIGIN=ORIGIN)

    def post(self, path, body=None, client=None, **extra):
        return (client or self.client).post(
            f"/api/v1{path}", data=body if body is not None else {}, content_type="application/json", HTTP_ORIGIN=ORIGIN, **extra
        )

    def register(self, email="awa@example.cm", lang=None):
        body = {
            "email": email,
            "password": "kusa-Secret-2026",
            "full_name": "Awa Ngono",
            "business_name": "Awa Couture",
            "business_type": "Boutique",
            "phone": "+237690000000",
        }
        if lang is not None:
            body["lang"] = lang
        with self.captureOnCommitCallbacks(execute=True):
            response = self.post("/auth/register", body)
        self.assertEqual(response.status_code, 201, response.content)
        return response

    def make_user(self, email="moussa@example.cm"):
        user = User.objects.create_user(username=email, email=email, password="kusa-Secret-2026", first_name="Moussa Bello")
        EmailVerification.objects.create(user=user, email=email, lang="en")
        return user

    # ── Register ────────────────────────────────────────────────────────────

    def test_register_sends_french_email_by_default_and_reports_unverified(self):
        response = self.register()
        self.assertIs(response.json()["data"]["user"]["email_verified"], False)
        self.assertEqual(len(mail.outbox), 1)
        message = mail.outbox[0]
        self.assertEqual(message.to, ["awa@example.cm"])
        self.assertEqual(message.subject, "Confirmez votre adresse email KUSA")
        self.assertIn("Bonjour Awa,", message.body)
        self.assertIn("3 jours", message.body)
        self.assertIn("https://kusa.example/verifier-email?token=", message.body)
        self.assertEqual(EmailVerification.objects.get(user__email="awa@example.cm").lang, "fr")

    def test_register_sends_english_email_when_asked(self):
        self.register(lang="en")
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].subject, "Confirm your KUSA email address")
        self.assertIn("Hello Awa,", mail.outbox[0].body)
        self.assertIn("3 days", mail.outbox[0].body)

    def test_unknown_lang_falls_back_to_french(self):
        self.register(lang="de")
        self.assertEqual(mail.outbox[0].subject, "Confirmez votre adresse email KUSA")

    def test_duplicate_registration_sends_no_second_email(self):
        self.register()
        with self.captureOnCommitCallbacks(execute=True):
            response = self.post("/auth/register", {
                "email": "awa@example.cm",
                "password": "kusa-Secret-2026",
                "full_name": "Awa Ngono",
                "business_name": "Autre",
            })
        self.assertEqual(response.status_code, 409)
        self.assertEqual(len(mail.outbox), 1)

    # ── Verify ──────────────────────────────────────────────────────────────

    def test_emailed_link_verifies_and_me_reports_it(self):
        self.register()
        token = token_from(mail.outbox[0])
        self.assertIs(self.client.get("/api/v1/auth/me").json()["data"]["user"]["email_verified"], False)

        response = self.post("/auth/email/verify", {"token": token}, client=Client())
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json(), {"data": {"verified": True}})

        me = self.client.get("/api/v1/auth/me")
        self.assertEqual(me.status_code, 200)
        self.assertIs(me.json()["data"]["user"]["email_verified"], True)
        self.assertIsNotNone(EmailVerification.objects.get(user__email="awa@example.cm").verified_at)

    def test_verify_is_idempotent_and_keeps_first_time(self):
        user = self.make_user()
        token = make_token(user)
        self.assertEqual(self.post("/auth/email/verify", {"token": token}).status_code, 200)
        first = EmailVerification.objects.get(user=user).verified_at
        again = self.post("/auth/email/verify", {"token": token})
        self.assertEqual(again.status_code, 200)
        self.assertEqual(again.json(), {"data": {"verified": True}})
        self.assertEqual(EmailVerification.objects.get(user=user).verified_at, first)

    def test_verify_works_for_users_created_before_the_feature(self):
        user = User.objects.create_user(username="old@example.cm", email="old@example.cm", password="kusa-Secret-2026")
        self.assertEqual(self.post("/auth/email/verify", {"token": make_token(user)}).status_code, 200)
        self.assertTrue(EmailVerification.objects.get(user=user).verified_at)

    def test_expired_token_is_rejected(self):
        user = self.make_user()
        four_days_ago = signing.b62_encode(int(time.time() - timedelta(days=4).total_seconds()))
        with mock.patch.object(signing.TimestampSigner, "timestamp", return_value=four_days_ago):
            token = make_token(user)
        response = self.post("/auth/email/verify", {"token": token})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["error"]["code"], "invalid_verification_link")
        self.assertIsNone(EmailVerification.objects.get(user=user).verified_at)

    def test_token_still_valid_just_under_three_days(self):
        user = self.make_user()
        almost = signing.b62_encode(int(time.time() - timedelta(days=3).total_seconds() + 60))
        with mock.patch.object(signing.TimestampSigner, "timestamp", return_value=almost):
            token = make_token(user)
        self.assertEqual(self.post("/auth/email/verify", {"token": token}).status_code, 200)

    def test_tampered_and_garbage_tokens_are_rejected(self):
        user = self.make_user()
        token = make_token(user)
        tampered = token[:-2] + ("AA" if not token.endswith("AA") else "BB")
        other_salt = signing.TimestampSigner(salt="something-else").sign_object({"u": user.pk, "e": user.email}, compress=True)
        for bad in (tampered, "bad", "", "x" * 600, other_salt):
            with self.subTest(token=bad[:20]):
                response = self.post("/auth/email/verify", {"token": bad})
                self.assertEqual(response.status_code, 400)
                self.assertEqual(response.json()["error"]["code"], "invalid_verification_link")
        self.assertIsNone(EmailVerification.objects.get(user=user).verified_at)

    def test_token_for_a_previous_address_is_rejected(self):
        user = self.make_user()
        token = make_token(user)
        user.email = "nouveau@example.cm"
        user.save(update_fields=["email"])
        self.assertEqual(self.post("/auth/email/verify", {"token": token}).status_code, 400)

    def test_token_for_inactive_user_is_rejected(self):
        user = self.make_user()
        token = make_token(user)
        User.objects.filter(pk=user.pk).update(is_active=False)
        self.assertEqual(self.post("/auth/email/verify", {"token": token}).status_code, 400)

    def test_password_reset_token_cannot_verify(self):
        # Same signer, different salt: tokens are not interchangeable.
        user = self.make_user()
        foreign = signing.TimestampSigner(salt=TOKEN_SALT + ".other").sign_object({"u": user.pk, "e": user.email})
        self.assertEqual(self.post("/auth/email/verify", {"token": foreign}).status_code, 400)

    def test_verify_rejects_cross_origin_requests(self):
        user = self.make_user()
        response = self.client.post(
            "/api/v1/auth/email/verify", data={"token": make_token(user)}, content_type="application/json", HTTP_ORIGIN="https://evil.example"
        )
        self.assertEqual(response.status_code, 403)
        self.assertIsNone(EmailVerification.objects.get(user=user).verified_at)

    # ── Resend ──────────────────────────────────────────────────────────────

    def test_resend_requires_a_session(self):
        self.assertEqual(self.post("/auth/email/resend").status_code, 401)

    def test_resend_sends_in_the_language_chosen_at_sign_up(self):
        user = self.make_user()  # lang="en"
        self.client.force_login(user)
        with self.captureOnCommitCallbacks(execute=True):
            response = self.post("/auth/email/resend")
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json(), {"data": {"sent": True, "already_verified": False}})
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].subject, "Confirm your KUSA email address")
        self.assertIn("Hello Moussa,", mail.outbox[0].body)
        # The resent link works.
        self.assertEqual(self.post("/auth/email/verify", {"token": token_from(mail.outbox[0])}).status_code, 200)

    def test_resend_is_a_no_op_once_verified(self):
        user = self.make_user()
        self.post("/auth/email/verify", {"token": make_token(user)})
        self.client.force_login(user)
        with self.captureOnCommitCallbacks(execute=True):
            response = self.post("/auth/email/resend")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"data": {"sent": False, "already_verified": True}})
        self.assertEqual(mail.outbox, [])

    def test_resend_is_throttled_per_user(self):
        user = self.make_user()
        self.client.force_login(user)
        for _ in range(3):
            with self.captureOnCommitCallbacks(execute=True):
                self.assertEqual(self.post("/auth/email/resend").status_code, 200)
        limited = self.post("/auth/email/resend")
        self.assertEqual(limited.status_code, 429)
        self.assertEqual(limited.json()["error"]["code"], "rate_limited")
        self.assertEqual(len(mail.outbox), 3)

        # Another user on the same address keeps their own allowance.
        other = Client(HTTP_ORIGIN=ORIGIN)
        other.force_login(self.make_user("binta@example.cm"))
        with self.captureOnCommitCallbacks(execute=True):
            self.assertEqual(self.post("/auth/email/resend", client=other).status_code, 200)

    def test_resend_enforces_csrf(self):
        user = self.make_user()
        client = Client(enforce_csrf_checks=True, HTTP_ORIGIN=ORIGIN)
        client.force_login(user)

        refused = self.post("/auth/email/resend", client=client)
        self.assertEqual(refused.status_code, 403)
        self.assertEqual(mail.outbox, [])

        token = client.get("/api/v1/auth/csrf").json()["data"]["token"]
        with self.captureOnCommitCallbacks(execute=True):
            accepted = self.post("/auth/email/resend", client=client, HTTP_X_CSRFTOKEN=token)
        self.assertEqual(accepted.status_code, 200, accepted.content)
        self.assertEqual(len(mail.outbox), 1)

    # ── Auth payloads ───────────────────────────────────────────────────────

    def test_login_reports_email_verified(self):
        user = self.make_user()
        login = self.post("/auth/login", {"email": user.email, "password": "kusa-Secret-2026"})
        self.assertIs(login.json()["data"]["user"]["email_verified"], False)
        self.post("/auth/email/verify", {"token": make_token(user)})
        login = self.post("/auth/login", {"email": user.email, "password": "kusa-Secret-2026"})
        self.assertEqual(login.status_code, 200)
        self.assertIs(login.json()["data"]["user"]["email_verified"], True)

    # ── Task ────────────────────────────────────────────────────────────────

    def test_task_skips_verified_and_missing_users(self):
        user = self.make_user()
        self.post("/auth/email/verify", {"token": make_token(user)})
        send_verification_email(user.pk, "fr")
        send_verification_email(999_999, "fr")
        self.assertEqual(mail.outbox, [])

    def test_task_retries_on_smtp_errors(self):
        from smtplib import SMTPException

        self.assertIn(SMTPException, send_verification_email.autoretry_for)
        self.assertIn(OSError, send_verification_email.autoretry_for)
