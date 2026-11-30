import json
from urllib.error import HTTPError, URLError
from unittest.mock import patch

from django.conf import settings
from django.test import SimpleTestCase
from rest_framework.test import APIClient


class ExternalAuthenticationTests(SimpleTestCase):
    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)
        self.client.credentials(HTTP_AUTHORIZATION="Bearer test-token")
        self.mock_urlopen = patch("apps.portal.authentication.urlopen").start()
        self.addCleanup(patch.stopall)

    def respond(self, payload):
        self.mock_urlopen.return_value.__enter__.return_value.read.return_value = json.dumps(payload).encode()

    def test_valid_bearer(self):
        self.respond({"success": True, "data": {"id": "test-user"}})
        self.assertEqual(self.client.get("/health/").status_code, 200)
        request = self.mock_urlopen.call_args.args[0]
        self.assertEqual(request.get_header("Authorization"), "Bearer test-token")

    def test_malformed_header(self):
        self.client.credentials(HTTP_AUTHORIZATION="Basic test-token")
        self.assertEqual(self.client.get("/health/").status_code, 401)
        self.mock_urlopen.assert_not_called()

    def test_rejected_or_expired_token(self):
        for code in (401, 403):
            with self.subTest(code=code):
                self.mock_urlopen.side_effect = HTTPError(settings.AUTH_ME_URL, code, "Rejected", {}, None)
                self.assertEqual(self.client.get("/health/").status_code, 401)

    def test_auth_service_unavailable(self):
        self.mock_urlopen.side_effect = URLError("Unavailable")
        self.assertEqual(self.client.get("/health/").status_code, 503)

    def test_auth_service_server_error(self):
        self.mock_urlopen.side_effect = HTTPError(settings.AUTH_ME_URL, 500, "Error", {}, None)
        self.assertEqual(self.client.get("/health/").status_code, 503)

    def test_invalid_json(self):
        self.mock_urlopen.return_value.__enter__.return_value.read.return_value = b"not json"
        self.assertEqual(self.client.get("/health/").status_code, 503)

    def test_unsuccessful_payload(self):
        self.respond({"success": False})
        self.assertEqual(self.client.get("/health/").status_code, 401)

    def test_missing_identity(self):
        self.respond({"success": True, "data": {}})
        self.assertEqual(self.client.get("/health/").status_code, 503)

    def test_cookie_read(self):
        self.client.credentials()
        self.client.cookies[settings.AUTH_ACCESS_COOKIE_NAME] = "cookie-token"
        self.respond({"success": True, "data": {"id": "test-user"}})
        self.assertEqual(self.client.get("/health/").status_code, 200)
        self.assertEqual(self.mock_urlopen.call_args.args[0].get_header("Authorization"), "Bearer cookie-token")

    def test_cookie_write_without_csrf_rejected(self):
        self.client.credentials()
        self.client.cookies[settings.AUTH_ACCESS_COOKIE_NAME] = "cookie-token"
        response = self.client.post("/api/v1/portal/admin/content/jobs/", {}, format="json")
        self.assertEqual(response.status_code, 403)
        self.mock_urlopen.assert_not_called()
