from unittest import TestCase

from apps.portal.index_coverage_import import parse_count, parse_rows


class IndexCoverageCountTests(TestCase):
    def test_formatted_whole_counts(self):
        for value in (1234, 1234.0, "1234", "1,234", "1,234.00"):
            self.assertEqual(parse_count(value), 1234)
        self.assertEqual(parse_count("0"), 0)

    def test_invalid_counts(self):
        for value in (-1, "1.5", "1,23", True, "2147483648"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                parse_count(value)

    def test_missing_values_are_not_zero(self):
        result = parse_rows([
            ["Date", "Indexed", "Not indexed"],
            ["2020-01-01", "1,234", 50.0],
            ["2020-01-02", "", "—"],
        ])
        self.assertEqual(result, {"report_date": "2020-01-01", "indexed": 1234, "not_indexed": 50})

    def test_no_complete_row(self):
        with self.assertRaisesRegex(ValueError, "both Indexed"):
            parse_rows([["Date", "Indexed", "Not indexed"], ["2020-01-01", None, 3]])
