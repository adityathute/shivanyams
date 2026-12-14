from unittest.mock import patch

from django.test import SimpleTestCase, override_settings
from rest_framework.test import APIRequestFactory

from apps.portal.geoip_language import (
    VisitorLanguage,
    detect_language,
    language_for_location,
)


class GeoIPLanguageTests(SimpleTestCase):
    def test_mapping(self):
        for country, region, expected in [
            ("IN", "MH", "mr"), ("IN", "GJ", "hi"),
            ("US", "CA", "en"), ("IN", None, None), (None, None, None),
        ]:
            with self.subTest(country=country, region=region):
                self.assertEqual(language_for_location(country, region), expected)

    @patch("apps.portal.geoip_language.maxminddb.open_database")
    def test_lookup(self, open_database):
        open_database.return_value.__enter__.return_value.get.return_value = {
            "country": {"iso_code": "IN"}, "subdivisions": [{"iso_code": "MH"}],
        }
        self.assertEqual(detect_language("8.8.8.8"), "mr")

    @patch("apps.portal.geoip_language.maxminddb.open_database", side_effect=OSError)
    def test_missing_database(self, open_database):
        self.assertIsNone(detect_language("8.8.8.8"))

    @patch("apps.portal.geoip_language.maxminddb.open_database")
    def test_private_ip(self, open_database):
        self.assertIsNone(detect_language("127.0.0.1"))
        open_database.assert_not_called()

    @override_settings(PORTAL_TRUSTED_PROXY_NETWORKS=[])
    @patch("apps.portal.geoip_language.detect_language", return_value="mr")
    def test_untrusted_header_and_private_response(self, detect):
        request = APIRequestFactory().get(
            "/visitor-language/", REMOTE_ADDR="8.8.8.8", HTTP_X_REAL_IP="1.1.1.1",
        )
        response = VisitorLanguage.as_view()(request)
        detect.assert_called_once_with("8.8.8.8")
        self.assertEqual(response.data, {"language": "mr"})
        self.assertEqual(response["Cache-Control"], "private, no-store")

    @override_settings(DEBUG=False)
    @patch("apps.portal.geoip_language.detect_language", return_value="hi")
    def test_public_lookup_for_hosted_auth(self, _detect):
        for origin in ("https://auth.shivanyams.com", "https://unrelated.example", "http://localhost:3001"):
            request = APIRequestFactory().get("/visitor-language/", HTTP_ORIGIN=origin)
            response = VisitorLanguage.as_view()(request)
            expected = origin if origin == "https://auth.shivanyams.com" else None
            self.assertEqual(response.get("Access-Control-Allow-Origin"), expected)
