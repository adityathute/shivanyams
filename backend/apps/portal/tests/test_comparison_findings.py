from django.test import SimpleTestCase

from apps.portal.duplicate_content import comparison_findings


class ComparisonFindingsTests(SimpleTestCase):
    def test_shared_narrative_threshold(self):
        self.assertEqual(len(comparison_findings(set(), 1, {"en": 90}, {"en": 35})), 2)
        self.assertEqual(len(comparison_findings(set(), 1, {"en": 89}, {"en": 35})), 1)
        self.assertEqual(len(comparison_findings(set(), 1, {"en": 90}, {"en": 34})), 1)

    def test_exact_and_near_use_shared_rules(self):
        self.assertEqual(len(comparison_findings({"exact narrative", "near narrative"}, 0, {}, {})), 2)
        self.assertEqual(comparison_findings({"similar topic"}, 0, {}, {}), [])
