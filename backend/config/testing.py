"""Shared helpers for the backend's tests (no tests here)."""

import json

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import Client, TestCase, override_settings

from apps.accounts.models import Merchant, MerchantMember
from apps.applications.models import Application
from apps.applications.services import issue_api_key

ORIGIN = "http://localhost:3000"
PASSWORD = "Kusa-Mobile-Money-2026!"


def make_member(email: str, *, role: str = MerchantMember.Role.OWNER, merchant: Merchant | None = None, password: str = PASSWORD):
    user = get_user_model().objects.create_user(username=email, email=email, password=password, first_name="Awa Ndongo")
    merchant = merchant or Merchant.objects.create(name=f"Boutique {email.split('@')[0]}")
    MerchantMember.objects.create(merchant=merchant, user=user, role=role)
    return user, merchant


def make_application(merchant: Merchant, user=None, name: str = "Boutique en ligne"):
    application = Application.objects.create(merchant=merchant, name=name, created_by=user)
    key, secret = issue_api_key(application, user)
    return application, key, secret


@override_settings(CORS_ALLOWED_ORIGINS=[ORIGIN], CSRF_TRUSTED_ORIGINS=[ORIGIN])
class APITestCase(TestCase):
    """JSON requests sent the way the Next.js proxy sends them."""

    def setUp(self):
        super().setUp()
        # Rate-limit counters live in the (locmem) cache: start every test clean.
        cache.clear()
        self.addCleanup(cache.clear)

    @staticmethod
    def _send(client: Client, method: str, path: str, data=None, **extra):
        kwargs = {"content_type": "application/json", "HTTP_ORIGIN": ORIGIN, **extra}
        if data is not None:
            kwargs["data"] = json.dumps(data)
        return getattr(client, method)(path, **kwargs)

    def post(self, path: str, data=None, client: Client | None = None, **extra):
        return self._send(client or self.client, "post", path, data, **extra)

    def patch(self, path: str, data=None, client: Client | None = None, **extra):
        return self._send(client or self.client, "patch", path, data, **extra)

    def delete(self, path: str, client: Client | None = None, **extra):
        return self._send(client or self.client, "delete", path, None, **extra)

    def get(self, path: str, client: Client | None = None, **extra):
        return (client or self.client).get(path, HTTP_ORIGIN=ORIGIN, **extra)

    def assertError(self, response, status: int, code: str):
        self.assertEqual(response.status_code, status, response.content)
        self.assertEqual(response.json()["error"]["code"], code)
