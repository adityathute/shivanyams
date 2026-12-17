from django.test import SimpleTestCase

from apps.portal.achievement_definitions import CONTRIBUTIONS, WEBSITE, levels


class AchievementRulesTests(SimpleTestCase):
    def test_thresholds_continue_past_million(self):
        self.assertEqual(list(levels(1_000_000, 1_000_000)), [1_000_000, 2_500_000])

    def test_integer_progression(self):
        self.assertEqual(list(levels(50)), [1, 2, 5, 10, 25, 50, 100])

    def test_catalogue_has_unique_keys_within_each_scope(self):
        for rules in (WEBSITE, CONTRIBUTIONS):
            keys = [rule["key"] for rule in rules]
            self.assertEqual(len(keys), len(set(keys)))

    def test_catalogue_at_least_one_hundred_scope_independent_definitions(self):
        self.assertGreaterEqual(len(WEBSITE) + len(CONTRIBUTIONS), 100)
