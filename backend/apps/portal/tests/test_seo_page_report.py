from datetime import date
from unittest.mock import Mock

from django.test import SimpleTestCase

from apps.portal.seo_metrics import search_page_report


class SearchPageReportTests(SimpleTestCase):
    def response(self, rows, code=200):
        response = Mock(ok=code == 200, status_code=code)
        response.json.return_value = {"rows": rows}
        return response

    def row(self, path, position, clicks=5):
        return {"keys": ["https://www.example.com/" + path], "clicks": clicks,
                "impressions": 100, "ctr": clicks / 100, "position": position}

    def report(self, session):
        return search_page_report(session, "https://example.invalid/api",
                                  "https://www.example.com", "sc-domain:example.com",
                                  date(2026, 11, 15), date(2026, 12, 14))

    def test_exact_non_overlapping_periods_and_missing_rows(self):
        session = Mock()
        session.post.side_effect = [
            self.response([self.row("jobs/a", 5), self.row("jobs/new", 7)]),
            self.response([self.row("jobs/a", 10), self.row("jobs/old", 12)]),
        ]
        report = self.report(session)
        self.assertTrue(report["available"])
        self.assertEqual(report["previous_start"], "2026-10-16")
        self.assertEqual(report["previous_end"], "2026-11-14")
        rows = {row["url"].rsplit("/", 1)[-1]: row for row in report["rows"]}
        self.assertEqual(rows["a"]["previous"]["position"] - rows["a"]["current"]["position"], 5)
        self.assertIsNone(rows["new"]["previous"])
        self.assertIsNone(rows["old"]["current"])
        for call in session.post.call_args_list:
            self.assertEqual(call.kwargs["json"]["dimensions"], ["page"])
            self.assertEqual(call.kwargs["json"]["aggregationType"], "auto")
            self.assertEqual(call.kwargs["json"]["dataState"], "final")
            self.assertEqual(call.kwargs["json"]["rowLimit"], 1000)

    def test_failed_comparison_does_not_publish_partial_report(self):
        session = Mock()
        session.post.side_effect = [self.response([]), self.response([], 429)]
        self.assertFalse(self.report(session)["available"])

    def test_other_origins_excluded_and_empty_report_valid(self):
        session = Mock()
        outside = self.row("jobs/a", 5)
        outside["keys"] = ["https://other.example.com/jobs/a"]
        session.post.side_effect = [self.response([outside]), self.response([])]
        report = self.report(session)
        self.assertTrue(report["available"])
        self.assertEqual(report["rows"], [])

    def test_malformed_metrics_rejected(self):
        session = Mock()
        bad = self.row("jobs/a", 5)
        bad["position"] = "invalid"
        session.post.return_value = self.response([bad])
        self.assertFalse(self.report(session)["available"])
        self.assertEqual(session.post.call_count, 1)
