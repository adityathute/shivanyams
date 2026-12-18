from unittest.mock import patch

from django.core.cache import cache
from django.test import TestCase

from apps.portal.models import SeoMeasurement
from apps.portal.seo_metrics import measurement_state, refresh_measurement

ORIGIN = "https://example.com"


class SeoMeasurementTests(TestCase):
    def setUp(self):
        cache.clear()

    @patch("apps.portal.seo_metrics.enabled", return_value=True)
    @patch("apps.portal.seo_metrics.pagespeed")
    def test_success_is_persistent_and_daily_refresh_is_skipped(self, fetch, _enabled):
        fetch.return_value = {"available": True, "scores": {"performance": 80}}
        first = refresh_measurement(ORIGIN, "pagespeed")
        self.assertEqual(first["report"]["scores"]["performance"], 80)
        cache.clear()
        second = refresh_measurement(ORIGIN, "pagespeed")
        self.assertFalse(second["due"])
        self.assertEqual(fetch.call_count, 1)

    @patch("apps.portal.seo_metrics.enabled", return_value=True)
    @patch("apps.portal.seo_metrics.pagespeed")
    def test_failure_keeps_previous_success(self, fetch, _enabled):
        SeoMeasurement.objects.create(origin=ORIGIN, service="pagespeed", latest={"available": True, "scores": {"performance": 80}})
        fetch.return_value = {"available": False, "reason": "Test failure"}
        state = refresh_measurement(ORIGIN, "pagespeed")
        self.assertEqual(state["report"]["scores"]["performance"], 80)
        self.assertEqual(state["last_attempt"]["reason"], "Test failure")

    @patch("apps.portal.seo_metrics.enabled", return_value=True)
    @patch("apps.portal.seo_metrics.crux")
    def test_no_field_data_is_retained(self, fetch, _enabled):
        fetch.return_value = {"available": False, "no_field_data": True}
        refresh_measurement(ORIGIN, "crux")
        state = measurement_state(ORIGIN, "crux")
        self.assertFalse(state["due"])
        self.assertTrue(state["last_attempt"]["no_field_data"])
