import re
from urllib.parse import parse_qs, urlparse

from django.contrib.auth import get_user_model
from django.core import mail
from django.test import Client

from apps.accounts.models import Merchant, MerchantMember
from config.testing import PASSWORD, APITestCase, make_member

User = get_user_model()

REGISTER = "/api/v1/auth/register"
LOGIN = "/api/v1/auth/login"
LOGOUT = "/api/v1/auth/logout"
ME = "/api/v1/auth/me"
RESET = "/api/v1/auth/password-reset"
RESET_CONFIRM = "/api/v1/auth/password-reset/confirm"
NEW_PASSWORD = "Nouveau-Mot-De-Passe-77!"


def signup(**overrides):
    return {
        "email": "awa@example.cm",
        "password": PASSWORD,
        "full_name": "Awa Ndongo",
        "business_name": "Boutique Awa",
        "business_type": "boutique",
        "phone": "+237 6 90 00 00 00",
        **overrides,
    }


class RegisterTests(APITestCase):
    def test_register_creates_account_merchant_and_session(self):
        response = self.post(REGISTER, signup())

        self.assertEqual(response.status_code, 201, response.content)
        self.assertIn("kusa_session", response.cookies)
        data = response.json()["data"]
        self.assertEqual(data["user"]["email"], "awa@example.cm")
        self.assertEqual(len(data["merchants"]), 1)
        self.assertEqual(data["merchants"][0]["role"], "owner")
        self.assertEqual(data["merchants"][0]["name"], "Boutique Awa")

        user = User.objects.get(email="awa@example.cm")
        membership = MerchantMember.objects.get(user=user)
        self.assertEqual(membership.role, MerchantMember.Role.OWNER)
        self.assertTrue(membership.is_active)
        self.assertEqual(Merchant.objects.count(), 1)
        # The new session is usable straight away.
        self.assertEqual(self.get(ME).status_code, 200)

    def test_duplicate_email_is_409_whatever_the_case(self):
        self.assertEqual(self.post(REGISTER, signup()).status_code, 201)
        response = self.post(REGISTER, signup(email="AWA@Example.cm", business_name="Autre boutique"), client=Client())

        self.assertError(response, 409, "email_already_registered")
        self.assertEqual(User.objects.count(), 1)
        self.assertEqual(Merchant.objects.count(), 1)

    def test_weak_password_is_422_with_details(self):
        response = self.post(REGISTER, signup(password="12345678"))

        self.assertError(response, 422, "validation_error")
        details = response.json()["error"]["details"]
        self.assertTrue(details)
        self.assertTrue(all(item["field"] == "password" for item in details))
        self.assertFalse(User.objects.exists())
        self.assertFalse(Merchant.objects.exists())

    def test_form_encoded_body_is_415(self):
        response = self.client.post(REGISTER, signup(), HTTP_ORIGIN="http://localhost:3000")

        self.assertError(response, 415, "unsupported_media_type")
        self.assertFalse(User.objects.exists())

    def test_foreign_origin_is_403(self):
        response = self.post(REGISTER, signup(), HTTP_ORIGIN="https://evil.example")

        self.assertError(response, 403, "forbidden")
        self.assertFalse(User.objects.exists())


class SessionTests(APITestCase):
    def setUp(self):
        super().setUp()
        self.user, self.merchant = make_member("awa@example.cm")

    def test_login_me_logout(self):
        self.assertError(self.get(ME), 401, "unauthorized")

        response = self.post(LOGIN, {"email": " AWA@example.cm ", "password": PASSWORD})
        self.assertEqual(response.status_code, 200, response.content)
        self.assertIn("kusa_session", response.cookies)
        self.assertEqual(response.json()["data"]["user"]["id"], self.user.pk)

        me = self.get(ME)
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.json()["data"]["merchants"][0]["id"], str(self.merchant.pk))

        self.assertEqual(self.post(LOGOUT).status_code, 200)
        self.assertError(self.get(ME), 401, "unauthorized")

    def test_wrong_password_is_401(self):
        response = self.post(LOGIN, {"email": "awa@example.cm", "password": "not-the-password"})

        self.assertError(response, 401, "invalid_credentials")
        self.assertNotIn("kusa_session", response.cookies)

    def test_login_requires_json(self):
        response = self.client.post(LOGIN, {"email": "awa@example.cm", "password": PASSWORD})

        self.assertError(response, 415, "unsupported_media_type")


class PasswordResetTests(APITestCase):
    def setUp(self):
        super().setUp()
        self.user, _ = make_member("awa@example.cm")

    def request_reset(self, email: str, **extra):
        with self.captureOnCommitCallbacks(execute=True):
            return self.post(RESET, {"email": email, **extra})

    def reset_link_params(self) -> dict:
        link = re.search(r"https?://\S+", mail.outbox[-1].body).group(0)
        query = parse_qs(urlparse(link).query)
        return {"uid": query["uid"][0], "token": query["token"][0]}

    def test_known_email_gets_a_french_link_by_default(self):
        response = self.request_reset("AWA@example.cm")

        self.assertEqual(response.status_code, 202)
        self.assertEqual(response.json(), {"data": {"accepted": True}})
        self.assertEqual(len(mail.outbox), 1)
        message = mail.outbox[0]
        self.assertEqual(message.to, ["awa@example.cm"])
        self.assertIn("mot de passe", message.subject)
        self.assertIn("/connexion?", message.body)
        self.assertEqual(set(self.reset_link_params()), {"uid", "token"})

    def test_english_email(self):
        self.request_reset("awa@example.cm", lang="en")

        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].subject, "Choose a new KUSA password")

    def test_unknown_email_gets_the_same_answer_and_no_email(self):
        response = self.request_reset("nobody@example.cm")

        self.assertEqual(response.status_code, 202)
        self.assertEqual(response.json(), {"data": {"accepted": True}})
        self.assertEqual(mail.outbox, [])

    def test_confirm_sets_the_password_and_signs_out_other_sessions(self):
        other_device = Client()
        other_device.force_login(self.user)
        self.assertEqual(self.get(ME, client=other_device).status_code, 200)

        self.request_reset("awa@example.cm")
        params = self.reset_link_params()
        response = self.post(RESET_CONFIRM, {**params, "password": NEW_PASSWORD})

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json(), {"data": {"reset": True}})
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(NEW_PASSWORD))
        self.assertError(self.get(ME, client=other_device), 401, "unauthorized")
        self.assertEqual(self.post(LOGIN, {"email": "awa@example.cm", "password": NEW_PASSWORD}).status_code, 200)

        # The link works once: the token is tied to the old password.
        again = self.post(RESET_CONFIRM, {**params, "password": "Encore-Un-Autre-99!"}, client=Client())
        self.assertError(again, 400, "invalid_reset_link")

    def test_weak_password_is_422_and_keeps_the_link_valid(self):
        self.request_reset("awa@example.cm")
        params = self.reset_link_params()

        response = self.post(RESET_CONFIRM, {**params, "password": "password"})
        self.assertError(response, 422, "validation_error")
        self.assertEqual(response.json()["error"]["details"][0]["field"], "password")
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(PASSWORD))

        self.assertEqual(self.post(RESET_CONFIRM, {**params, "password": NEW_PASSWORD}).status_code, 200)

    def test_tampered_or_malformed_links_are_400(self):
        self.request_reset("awa@example.cm")
        params = self.reset_link_params()

        for bad in (
            {**params, "token": params["token"][:-1] + ("a" if params["token"][-1] != "a" else "b")},
            {**params, "uid": "Zm9v"},
            {**params, "uid": "!!!"},
            {"uid": "", "token": ""},
        ):
            with self.subTest(bad=bad):
                self.assertError(self.post(RESET_CONFIRM, {**bad, "password": NEW_PASSWORD}), 400, "invalid_reset_link")
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(PASSWORD))


class RateLimitTests(APITestCase):
    def test_login_is_limited_per_minute(self):
        for _ in range(10):
            self.assertEqual(self.post(LOGIN, {"email": "x@example.cm", "password": "wrong"}).status_code, 401)

        self.assertError(self.post(LOGIN, {"email": "x@example.cm", "password": "wrong"}), 429, "rate_limited")

    def test_routes_keep_separate_counters(self):
        # Register allows 5/min. Had it shared login's counter (Ninja's plain
        # AnonRateThrottle), ten logins would already have blocked it.
        for _ in range(10):
            self.post(LOGIN, {"email": "x@example.cm", "password": "wrong"})
        self.assertError(self.post(LOGIN, {"email": "x@example.cm", "password": "wrong"}), 429, "rate_limited")

        self.assertEqual(self.post(REGISTER, signup()).status_code, 201)
        self.assertEqual(self.post(RESET, {"email": "awa@example.cm"}, client=Client()).status_code, 202)

    def test_limits_are_per_client_address(self):
        for _ in range(10):
            self.post(LOGIN, {"email": "x@example.cm", "password": "wrong"}, HTTP_X_FORWARDED_FOR="198.51.100.7")
        self.assertError(
            self.post(LOGIN, {"email": "x@example.cm", "password": "wrong"}, HTTP_X_FORWARDED_FOR="198.51.100.7"),
            429,
            "rate_limited",
        )

        other = self.post(LOGIN, {"email": "y@example.cm", "password": "wrong"}, HTTP_X_FORWARDED_FOR="203.0.113.9")
        self.assertError(other, 401, "invalid_credentials")

    def test_rotating_forged_addresses_cannot_bypass_the_account_limit(self):
        # Each attempt claims a new client address; the per-account counter still holds.
        for i in range(10):
            response = self.post(LOGIN, {"email": "x@example.cm", "password": "wrong"}, HTTP_X_FORWARDED_FOR=f"198.51.100.{i}")
            self.assertEqual(response.status_code, 401)
        blocked = self.post(LOGIN, {"email": "X@Example.cm ", "password": "wrong"}, HTTP_X_FORWARDED_FOR="203.0.113.250")
        self.assertError(blocked, 429, "rate_limited")

    def test_password_reset_is_limited(self):
        for _ in range(5):
            self.assertEqual(self.post(RESET, {"email": "nobody@example.cm"}).status_code, 202)

        self.assertError(self.post(RESET, {"email": "nobody@example.cm"}), 429, "rate_limited")
