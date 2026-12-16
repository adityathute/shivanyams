# File Location: shivanyams/backend/apps/portal/tests/test_notification_sources.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 99ec2a59b0eb0859a2b3deb674e107ce0d3a8407
# Cleanup Status: Cleanup Pending
# Cleanup Info: Offline registry tests; integration pending. UI/SDK/CSS: 0.

from dataclasses import replace
from unittest import TestCase

from apps.portal.data.notification_sources import (
    MANUAL_CATEGORIES,
    MONITORED_CATEGORIES,
    SOURCES,
    validate_sources,
)


class NotificationSourceTests(TestCase):
    def test_registry_valid(self):
        validate_sources()
        self.assertEqual(len(SOURCES), 11)

    def test_category_scope(self):
        self.assertEqual(len(MONITORED_CATEGORIES), 6)
        self.assertEqual(MANUAL_CATEGORIES, {"videos", "tools"})
        self.assertFalse(MONITORED_CATEGORIES & MANUAL_CATEGORIES)

    def test_reject_manual_category(self):
        with self.assertRaises(ValueError):
            validate_sources((replace(SOURCES[0], categories=("videos",)),))

    def test_reject_duplicate(self):
        with self.assertRaises(ValueError):
            validate_sources((SOURCES[0], SOURCES[0]))

    def test_reject_unsafe_config(self):
        for url in ("http://ssc.gov.in", "https://user@ssc.gov.in", "https://ssc.gov.in:8080"):
            with self.subTest(url=url), self.assertRaises(ValueError):
                validate_sources((replace(SOURCES[0], url=url),))
        with self.assertRaises(ValueError):
            validate_sources((replace(SOURCES[0], interval_minutes=1),))
