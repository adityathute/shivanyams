from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase, override_settings

from apps.portal.network_statistics import anonymous_network_report


class AnonymousNetworkTests(SimpleTestCase):
    @override_settings(PORTAL_GEOIP_ANONYMOUS_PATH="")
    def test_unconfigured_is_unknown_not_zero(self):
        web = MagicMock()
        web.count.return_value = 7
        web.filter.return_value.count.return_value = 7
        web.exclude.return_value.order_by.return_value.values.return_value.annotate.return_value.order_by.return_value.__getitem__.return_value = []
        result = anonymous_network_report(web)
        self.assertFalse(result["available"])
        self.assertIsNone(result["listed_views"])
        self.assertEqual(result["unclassified_views"], 7)

    @override_settings(PORTAL_GEOIP_ANONYMOUS_PATH="/example.mmdb")
    @patch("apps.portal.network_statistics.maxminddb.open_database")
    def test_classifications_overlap_and_unknown_coverage(self, opened):
        web = MagicMock()
        web.count.return_value = 10
        web.filter.return_value.count.return_value = 1
        web.exclude.return_value.order_by.return_value.values.return_value.annotate.return_value.order_by.return_value.__getitem__.return_value = [
            {"ip_address": "8.8.8.8", "views": 4},
            {"ip_address": "1.1.1.1", "views": 3},
            {"ip_address": "127.0.0.1", "views": 2},
        ]
        reader = opened.return_value.__enter__.return_value
        reader.metadata.return_value = SimpleNamespace(database_type="GeoIP2-Anonymous-IP")
        reader.get.side_effect = [{"is_anonymous_vpn": True, "is_hosting_provider": True}, None]
        result = anonymous_network_report(web)
        self.assertTrue(result["available"])
        self.assertEqual(result["checked_views"], 7)
        self.assertEqual(result["listed_views"], 4)
        self.assertEqual(result["not_listed_views"], 3)
        self.assertEqual(result["unclassified_views"], 3)
        self.assertEqual(result["missing_ip_views"], 1)
        self.assertEqual(result["nonpublic_ip_views"], 2)
        self.assertEqual(result["eligible_public_ip_views"], 7)
        self.assertEqual({row["category"]: row["views"] for row in result["categories"]}["vpn"], 4)
        self.assertEqual(reader.get.call_count, 2)
