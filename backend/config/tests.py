from django.test import SimpleTestCase, override_settings


class MetricsEndpointTests(SimpleTestCase):
    @override_settings(PROMETHEUS_METRICS_TOKEN="scrape-token-123", DEBUG=False)
    def test_token_is_required_when_set(self):
        missing = self.client.get("/metrics")
        self.assertEqual(missing.status_code, 401)
        self.assertEqual(missing["WWW-Authenticate"], "Bearer")
        self.assertEqual(self.client.get("/metrics", HTTP_AUTHORIZATION="Bearer wrong-token").status_code, 401)
        self.assertEqual(self.client.get("/metrics", HTTP_AUTHORIZATION="scrape-token-12").status_code, 401)

        response = self.client.get("/metrics", HTTP_AUTHORIZATION="Bearer scrape-token-123")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"django_http_requests", response.content)

    @override_settings(PROMETHEUS_METRICS_TOKEN="", DEBUG=False)
    def test_closed_without_token_outside_debug(self):
        self.assertEqual(self.client.get("/metrics").status_code, 404)
        self.assertEqual(self.client.get("/metrics", HTTP_AUTHORIZATION="Bearer anything").status_code, 404)

    @override_settings(PROMETHEUS_METRICS_TOKEN="", DEBUG=True)
    def test_open_in_debug_without_token(self):
        self.assertEqual(self.client.get("/metrics").status_code, 200)


class HealthTests(SimpleTestCase):
    def test_health(self):
        response = self.client.get("/health/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})
