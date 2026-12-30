"""Unit tests for the read-only MCP adapter's input and transport guards."""
import json
import unittest
from unittest.mock import MagicMock, patch

import server


class PagingTests(unittest.TestCase):
    def test_valid_paging(self):
        self.assertEqual(server.paging(2, 10), {"page": 2, "page_size": 10})

    def test_rejects_out_of_range_paging(self):
        for page, size in ((0, 10), (10001, 10), (1, 0), (1, 21)):
            with self.subTest(page=page, size=size), self.assertRaises(ValueError):
                server.paging(page, size)


class FetchTests(unittest.TestCase):
    @patch("server.urlopen")
    def test_fetch_returns_json_and_only_non_null_query_values(self, mocked):
        response = MagicMock()
        response.__enter__.return_value.read.return_value = json.dumps({"results": []}).encode()
        mocked.return_value = response
        self.assertEqual(server.fetch("search/", q="jobs", lang="en", category=None), {"results": []})
        request = mocked.call_args.args[0]
        self.assertIn("q=jobs", request.full_url)
        self.assertIn("lang=en", request.full_url)
        self.assertNotIn("category", request.full_url)

    @patch("server.urlopen")
    def test_fetch_rejects_oversized_response(self, mocked):
        response = MagicMock()
        response.__enter__.return_value.read.return_value = b"x" * 2_000_001
        mocked.return_value = response
        with self.assertRaisesRegex(ValueError, "Response too large"):
            server.fetch("latest/")


if __name__ == "__main__":
    unittest.main()
