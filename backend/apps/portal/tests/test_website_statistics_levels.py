from types import SimpleNamespace

from django.test import SimpleTestCase
from rest_framework.exceptions import ValidationError

from apps.portal.staff_access import (
    effective_grants,
    validate_role_permissions,
    website_statistics_level,
)


class WebsiteStatisticsLevelsTests(SimpleTestCase):
    def grants(self, permissions, role="custom", active=True):
        return effective_grants(SimpleNamespace(is_active=active, role=role, permissions=permissions, categories=[]))[0]

    def test_existing_and_new_levels(self):
        for level, permission in enumerate(("statistics.website", "statistics.website.standard", "statistics.website.advanced"), 1):
            grants = self.grants([permission])
            self.assertEqual(website_statistics_level(grants), level)
            self.assertIn("statistics.website", grants)
            self.assertNotIn("posts.statistics", grants)

    def test_no_access_and_role_ceiling(self):
        self.assertEqual(website_statistics_level(self.grants([])), 0)
        self.assertEqual(website_statistics_level(self.grants(["statistics.website.advanced"], role="statistics")), 0)
        self.assertEqual(website_statistics_level(self.grants(["statistics.website"], active=False)), 0)

    def test_conflicting_levels(self):
        permissions = ["statistics.website", "statistics.website.advanced"]
        with self.assertRaises(ValidationError):
            validate_role_permissions("custom", permissions)
        self.assertEqual(website_statistics_level(self.grants(permissions)), 0)
