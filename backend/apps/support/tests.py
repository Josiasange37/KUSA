from django.core import mail
from django.test import override_settings

from apps.support.models import ContactRequest
from config.testing import APITestCase

CONTACT = "/api/v1/contact"
REQUEST = {
    "name": "Jean  Mbarga",
    "email": "Jean@Example.cm",
    "subject": "Démo",
    "message": "Nous voulons encaisser Orange Money au comptoir.",
    "company": "Supermarché Mbarga",
    "business_type": "supermarché",
    "phone": "+237 6 77 00 00 00",
    "language": "fr",
}


@override_settings(CONTACT_NOTIFY_EMAIL="team@kusa.test")
class ContactTests(APITestCase):
    def send(self, data=None, **extra):
        with self.captureOnCommitCallbacks(execute=True):
            return self.post(CONTACT, REQUEST if data is None else data, **extra)

    def test_request_is_stored_and_the_team_is_emailed(self):
        response = self.send()

        self.assertEqual(response.status_code, 201, response.content)
        contact = ContactRequest.objects.get()
        self.assertEqual(response.json()["data"]["id"], str(contact.pk))
        self.assertEqual(contact.name, "Jean Mbarga")
        self.assertEqual(contact.email, "jean@example.cm")
        self.assertEqual(contact.language, "fr")
        self.assertIsNotNone(contact.notified_at)

        self.assertEqual(len(mail.outbox), 1)
        message = mail.outbox[0]
        self.assertEqual(message.to, ["team@kusa.test"])
        self.assertEqual(message.reply_to, ["jean@example.cm"])
        self.assertIn("Supermarché Mbarga", message.subject)
        self.assertIn(REQUEST["message"], message.body)

    def test_unknown_language_falls_back_to_french(self):
        self.send({**REQUEST, "language": "de"})

        self.assertEqual(ContactRequest.objects.get().language, "fr")

    def test_invalid_fields_are_422_with_details(self):
        response = self.send({**REQUEST, "name": "J", "email": "not-an-email", "message": "court", "subject": ""})

        self.assertError(response, 422, "validation_error")
        fields = {item["field"] for item in response.json()["error"]["details"]}
        self.assertEqual(fields, {"name", "email", "message", "subject"})
        self.assertFalse(ContactRequest.objects.exists())
        self.assertEqual(mail.outbox, [])

    def test_missing_field_is_422(self):
        data = {key: value for key, value in REQUEST.items() if key != "email"}

        response = self.send(data)

        self.assertError(response, 422, "validation_error")
        self.assertIn("email", {item["field"] for item in response.json()["error"]["details"]})

    def test_requires_json(self):
        response = self.client.post(CONTACT, REQUEST, HTTP_ORIGIN="http://localhost:3000")

        self.assertError(response, 415, "unsupported_media_type")
        self.assertFalse(ContactRequest.objects.exists())

    def test_rate_limited_per_address(self):
        for _ in range(5):
            self.assertEqual(self.send().status_code, 201)

        self.assertError(self.send(), 429, "rate_limited")
        self.assertEqual(ContactRequest.objects.count(), 5)
        self.assertEqual(self.send(HTTP_X_FORWARDED_FOR="203.0.113.9").status_code, 201)
