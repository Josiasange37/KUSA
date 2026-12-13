import hashlib

from django.test import Client

from apps.accounts.models import MerchantMember
from apps.applications.models import APIKey, Application
from config.testing import APITestCase, make_application, make_member

APPLICATIONS = "/api/v1/applications"


class ApplicationTests(APITestCase):
    def setUp(self):
        super().setUp()
        self.user, self.merchant = make_member("owner@example.cm")
        self.client.force_login(self.user)

    def test_create_returns_the_key_once_and_stores_only_its_hash(self):
        response = self.post(APPLICATIONS, {"name": "  Boutique   en ligne ", "platform": "website"})

        self.assertEqual(response.status_code, 201, response.content)
        data = response.json()["data"]
        self.assertEqual(data["application"]["name"], "Boutique en ligne")
        self.assertEqual(data["application"]["merchant_id"], str(self.merchant.pk))
        secret = data["api_key"]["secret"]
        self.assertTrue(secret.startswith(data["api_key"]["key_prefix"] + "_"))
        self.assertTrue(secret.startswith("kusa_test_"))
        self.assertNotIn("secret", data["application"]["api_keys"][0])

        key = APIKey.objects.get(pk=data["api_key"]["id"])
        self.assertEqual(key.secret_hash, hashlib.sha256(secret.encode()).hexdigest())
        stored = [str(value) for value in APIKey.objects.values_list(*[f.attname for f in APIKey._meta.concrete_fields]).get()]
        self.assertNotIn(secret, stored)

        listed = self.get(APPLICATIONS)
        self.assertEqual(listed.status_code, 200)
        self.assertNotIn(secret, listed.content.decode())
        self.assertNotIn("secret", listed.json()["data"][0]["api_keys"][0])

    def test_name_conflict_is_409_ignoring_case(self):
        self.assertEqual(self.post(APPLICATIONS, {"name": "Boutique en ligne"}).status_code, 201)

        response = self.post(APPLICATIONS, {"name": "BOUTIQUE EN LIGNE"})

        self.assertError(response, 409, "application_name_conflict")
        self.assertEqual(Application.objects.count(), 1)
        self.assertEqual(APIKey.objects.count(), 1)

    def test_rotate_revokes_the_previous_key(self):
        application, old_key, old_secret = make_application(self.merchant, self.user)

        response = self.post(f"{APPLICATIONS}/{application.pk}/api-keys/rotate")

        self.assertEqual(response.status_code, 200, response.content)
        new_secret = response.json()["data"]["secret"]
        self.assertNotEqual(new_secret, old_secret)
        old_key.refresh_from_db()
        self.assertIsNotNone(old_key.revoked_at)
        self.assertEqual(APIKey.objects.filter(application=application, revoked_at__isnull=True).count(), 1)

        api = Client()
        self.assertEqual(api.get("/api/v1/payments", HTTP_AUTHORIZATION=f"Bearer {old_secret}").status_code, 401)
        self.assertEqual(api.get("/api/v1/payments", HTTP_AUTHORIZATION=f"Bearer {new_secret}").status_code, 200)

    def test_revoke(self):
        application, key, secret = make_application(self.merchant, self.user)
        path = f"{APPLICATIONS}/{application.pk}/api-keys/{key.pk}"

        self.assertEqual(self.delete(path).status_code, 204)
        key.refresh_from_db()
        self.assertIsNotNone(key.revoked_at)
        self.assertEqual(Client().get("/api/v1/payments", HTTP_AUTHORIZATION=f"Bearer {secret}").status_code, 401)
        self.assertError(self.delete(path), 404, "not_found")

    def test_another_merchants_user_gets_404(self):
        application, key, _ = make_application(self.merchant, self.user)
        outsider, _ = make_member("outsider@example.cm")
        other = Client()
        other.force_login(outsider)

        self.assertError(self.post(f"{APPLICATIONS}/{application.pk}/api-keys/rotate", client=other), 404, "not_found")
        self.assertError(self.delete(f"{APPLICATIONS}/{application.pk}/api-keys/{key.pk}", client=other), 404, "not_found")
        self.assertEqual(self.get(APPLICATIONS, client=other).json()["data"], [])
        key.refresh_from_db()
        self.assertIsNone(key.revoked_at)

    def test_create_for_another_merchant_is_403(self):
        _, other_merchant = make_member("outsider@example.cm")

        response = self.post(APPLICATIONS, {"name": "Intrusion", "merchant_id": str(other_merchant.pk)})

        self.assertError(response, 403, "forbidden")
        self.assertFalse(Application.objects.exists())

    def test_analyst_cannot_manage_applications(self):
        analyst, _ = make_member("analyst@example.cm", role=MerchantMember.Role.ANALYST, merchant=self.merchant)
        application, _, _ = make_application(self.merchant, self.user)
        client = Client()
        client.force_login(analyst)

        self.assertError(self.post(APPLICATIONS, {"name": "Autre app"}, client=client), 403, "forbidden")
        self.assertError(self.post(f"{APPLICATIONS}/{application.pk}/api-keys/rotate", client=client), 403, "forbidden")

    def test_signed_out_is_401(self):
        self.assertError(self.post(APPLICATIONS, {"name": "Boutique"}, client=Client()), 401, "unauthorized")


class CSRFTests(APITestCase):
    def setUp(self):
        super().setUp()
        self.user, _ = make_member("owner@example.cm")
        self.browser = Client(enforce_csrf_checks=True)
        self.browser.force_login(self.user)

    def test_session_write_without_token_is_403(self):
        response = self.post(APPLICATIONS, {"name": "Boutique en ligne"}, client=self.browser)

        self.assertEqual(response.status_code, 403, response.content)
        self.assertFalse(Application.objects.exists())

    def test_session_write_with_the_cookie_token_succeeds(self):
        self.assertEqual(self.get("/api/v1/auth/csrf", client=self.browser).status_code, 200)
        token = self.browser.cookies["kusa_csrftoken"].value

        response = self.post(APPLICATIONS, {"name": "Boutique en ligne"}, client=self.browser, HTTP_X_CSRFTOKEN=token)

        self.assertEqual(response.status_code, 201, response.content)

    def test_wrong_token_is_403(self):
        self.get("/api/v1/auth/csrf", client=self.browser)

        response = self.post(APPLICATIONS, {"name": "Boutique en ligne"}, client=self.browser, HTTP_X_CSRFTOKEN="x" * 32)

        self.assertEqual(response.status_code, 403)
        self.assertFalse(Application.objects.exists())
