# File Location: shivanyams/backend/apps/portal/tests/test_authentication.py
# References: shivanya-sdk (sdk-v2); shivanya-auth (auth-v2), read-only.
# Repository Commit: dc1f8070435047b676139181ef321cff445da7b3
# Cleanup Status: Cleanup Pending
# Cleanup Info: Add malformed upstream payload, redirect, credential precedence and CSRF origin/token tests; retain settings tests. Runtime pending. UI/SDK/custom/CSS: 0.

import json
import runpy
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError, URLError

from decouple import Config, RepositoryEmpty
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.test import SimpleTestCase, override_settings
from rest_framework.test import APIClient

from apps.portal.authentication import RejectAuthRedirects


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

    def test_non_boolean_success_rejected(self):
        for success in ("false", "true", 1, [], {}):
            with self.subTest(success=success):
                self.respond({"success": success, "data": {"id": "test-user"}})
                self.assertEqual(self.client.get("/health/").status_code, 401)

    def test_invalid_identity_values_rejected(self):
        for user_id in (None, "", " ", " padded ", "bad\nvalue", True, False, 0, -1, 1.5, [], {}, "a" * 129):
            with self.subTest(user_id=user_id):
                self.respond({"success": True, "data": {"id": user_id}})
                self.assertEqual(self.client.get("/health/").status_code, 503)

    def test_legacy_scalar_identity_supported(self):
        for data in ({"id": 42}, {"user_id": "legacy-user"}):
            with self.subTest(data=data):
                self.respond({"success": True, "data": data})
                self.assertEqual(self.client.get("/health/").status_code, 200)

    def test_auth_redirect_is_not_followed(self):
        handler = RejectAuthRedirects()
        self.assertIsNone(handler.redirect_request(None, None, 302, "", {}, "https://example.invalid"))
        self.mock_urlopen.side_effect = HTTPError(settings.AUTH_ME_URL, 302, "Redirect", {}, None)
        self.assertEqual(self.client.get("/health/").status_code, 503)

    def test_bearer_precedes_cookie_and_malformed_header_does_not_fallback(self):
        self.client.cookies[settings.AUTH_ACCESS_COOKIE_NAME] = "cookie-token"
        self.respond({"success": True, "data": {"id": "test-user"}})
        self.assertEqual(self.client.get("/health/").status_code, 200)
        self.assertEqual(self.mock_urlopen.call_args.args[0].get_header("Authorization"), "Bearer test-token")
        self.mock_urlopen.reset_mock()
        self.client.credentials(HTTP_AUTHORIZATION="Bearer")
        self.assertEqual(self.client.get("/health/").status_code, 401)
        self.mock_urlopen.assert_not_called()

    @override_settings(
        CSRF_TRUSTED_ORIGINS=["https://www.example.test"],
        SECURE_SSL_REDIRECT=False,
    )
    def test_cookie_csrf_origin_and_token_validation(self):
        self.client.credentials()
        self.client.cookies[settings.AUTH_ACCESS_COOKIE_NAME] = "cookie-token"
        self.client.cookies[settings.CSRF_COOKIE_NAME] = "a" * 32
        self.respond({"success": True, "data": {"id": "test-user"}})
        for origin, token in (
            ("https://untrusted.example.test", "a" * 32),
            ("https://www.example.test", "b" * 32),
        ):
            with self.subTest(origin=origin):
                response = self.client.post(
                    "/health/", {}, secure=True, HTTP_ORIGIN=origin, HTTP_X_CSRFTOKEN=token,
                )
                self.assertEqual(response.status_code, 403)
                self.mock_urlopen.assert_not_called()
        response = self.client.post(
            "/health/", {}, secure=True,
            HTTP_ORIGIN="https://www.example.test", HTTP_X_CSRFTOKEN="a" * 32,
        )
        # Authentication succeeds; this read-only endpoint then rejects POST.
        self.assertEqual(response.status_code, 405)
        self.mock_urlopen.assert_called_once()


class SecurityConfigurationTests(SimpleTestCase):
    def load_settings(self, **overrides):
        """Evaluate the actual settings source with isolated environment values."""
        values = {
            "DJANGO_SECRET_KEY": "test-only-secret",
            "DB_NAME": "test",
            "DB_USER": "test",
            "DB_PASSWORD": "test",
            "PORTAL_ARTICLE_IMAGE_DIR": str(Path(settings.BASE_DIR).parent / "test-article-images"),
            **overrides,
        }
        source = Path(settings.BASE_DIR) / "config" / "settings.py"
        with (
            patch.dict("os.environ", {key: str(value) for key, value in values.items()}, clear=True),
            patch("decouple.config", Config(RepositoryEmpty())),
        ):
            return runpy.run_path(str(source))

    def test_production_and_local_security_defaults(self):
        for debug in (False, True):
            with self.subTest(debug=debug):
                config = self.load_settings(DJANGO_DEBUG=debug)
                for name in ("SECURE_SSL_REDIRECT", "SESSION_COOKIE_SECURE", "CSRF_COOKIE_SECURE"):
                    self.assertEqual(config[name], not debug)
                self.assertEqual(config["SECURE_HSTS_SECONDS"], 0)
                self.assertFalse(config["SECURE_HSTS_INCLUDE_SUBDOMAINS"])
                self.assertFalse(config["SECURE_HSTS_PRELOAD"])
                self.assertIsNone(config["SECURE_PROXY_SSL_HEADER"])
                self.assertIsNone(config["CSRF_COOKIE_DOMAIN"])

    def test_explicit_proxy_and_cookie_scope(self):
        config = self.load_settings(
            DJANGO_USE_X_FORWARDED_PROTO=True,
            CSRF_COOKIE_DOMAIN=".shivanyams.com",
            CORS_ALLOWED_ORIGINS="https://www.shivanyams.com",
        )
        self.assertEqual(config["SECURE_PROXY_SSL_HEADER"], ("HTTP_X_FORWARDED_PROTO", "https"))
        self.assertEqual(config["CSRF_COOKIE_DOMAIN"], ".shivanyams.com")
        self.assertEqual(config["CSRF_TRUSTED_ORIGINS"], ["https://www.shivanyams.com"])
        self.assertIsNone(self.load_settings(CSRF_COOKIE_DOMAIN="")["CSRF_COOKIE_DOMAIN"])

    def test_hsts_preload_requires_valid_policy(self):
        for duration, include_subdomains, preload in (
            (-1, False, False),
            (300, True, True),
            (31536000, False, True),
        ):
            with self.subTest(duration=duration, include_subdomains=include_subdomains):
                with self.assertRaises(ImproperlyConfigured):
                    self.load_settings(
                        DJANGO_SECURE_HSTS_SECONDS=duration,
                        DJANGO_SECURE_HSTS_INCLUDE_SUBDOMAINS=include_subdomains,
                        DJANGO_SECURE_HSTS_PRELOAD=preload,
                    )
        config = self.load_settings(
            DJANGO_SECURE_HSTS_SECONDS=31536000,
            DJANGO_SECURE_HSTS_INCLUDE_SUBDOMAINS=True,
            DJANGO_SECURE_HSTS_PRELOAD=True,
        )
        self.assertTrue(config["SECURE_HSTS_PRELOAD"])

    def test_explicit_image_storage_does_not_require_home_directory(self):
        directory = str(Path(settings.BASE_DIR).parent / "test-article-images")
        with patch("pathlib.Path.home", side_effect=RuntimeError("No home directory")):
            self.assertEqual(self.load_settings(PORTAL_ARTICLE_IMAGE_DIR=directory)["PORTAL_ARTICLE_IMAGE_DIR"], directory)
            with self.assertRaisesMessage(ImproperlyConfigured, "Set PORTAL_ARTICLE_IMAGE_DIR"):
                self.load_settings(PORTAL_ARTICLE_IMAGE_DIR="")
