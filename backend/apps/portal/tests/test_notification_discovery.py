# File Location: shivanyams/backend/apps/portal/tests/test_notification_discovery.py
# References: shivanya-sdk (sdk-dev), shivanya-auth (auth-dev); read-only.
# Repository baseline: 0182bb48aea23aaaedddeb0e207992d1a624efb0
# Cleanup Status: Cleanup Pending
# Cleanup Info: Offline parsing and transport safety tests; live integration pending. UI/SDK/CSS: 0.

import gzip
import zlib
from dataclasses import replace
from datetime import date
from email.message import Message
from io import BytesIO
from unittest import TestCase
from unittest.mock import patch
from urllib.error import HTTPError, URLError

from apps.portal.data.notification_sources import SOURCES
from apps.portal.notification_discovery import (
    MAX_BYTES,
    MAX_CANDIDATES,
    NoRedirect,
    decode_html_body,
    failure_diagnostic,
    fetch_source,
    official_link,
    parse_notices,
    parse_source_html,
    scan_source,
    source_document_link,
)

SOURCE = SOURCES[0]


class NotificationDiscoveryTests(TestCase):
    def test_pdf_and_multilingual_notice_candidates(self):
        candidates, truncated = parse_notices(SOURCE, '''
            <a href="/files/notice.PDF#page=1">New <strong>Recruitment</strong></a>
            <a href="/files/notice.PDF#page=2">Duplicate</a>
            <a href="/updates/42">भरतीची नवीन सूचना</a>
            <a href="/updates/43">परीक्षा परिणाम घोषित</a>
            <a href="/about">About us</a><a href="/results">Results</a>
        ''')
        self.assertEqual(len(candidates), 3)
        self.assertEqual(candidates[0].title, "New Recruitment")
        self.assertEqual(candidates[0].document_type, "pdf")
        self.assertEqual(candidates[0].url, "https://ssc.gov.in/files/notice.PDF")
        self.assertFalse(truncated)

    def test_unsafe_and_external_links_rejected(self):
        for href in (
            "https://evil.example/notice.pdf", "http://ssc.gov.in/notice.pdf",
            "//ssc.gov.in.evil.example/notice.pdf", "https://user@ssc.gov.in/notice.pdf",
            "https://ssc.gov.in:8080/notice.pdf", "javascript:alert(1)",
            "https://127.0.0.1/notice.pdf", "#section", "\\\\evil.example/notice.pdf",
        ):
            with self.subTest(href=href):
                self.assertIsNone(official_link(SOURCE.url, href))

    def test_relative_link_and_query_preserved(self):
        self.assertEqual(official_link(SOURCE.url, "../notice?id=2#top"),
                         "https://ssc.gov.in/notice?id=2")

    def test_candidate_limit(self):
        html = "".join(f'<a href="/notice/{i}.pdf">Notice {i}</a>'
                       for i in range(MAX_CANDIDATES + 1))
        candidates, truncated = parse_notices(SOURCE, html)
        self.assertEqual(len(candidates), MAX_CANDIDATES)
        self.assertTrue(truncated)

    def test_empty_source_not_reported_as_verified(self):
        result = scan_source(SOURCE, fetch=lambda source: "<html></html>")
        self.assertEqual(result["status"], "no_candidates")
        self.assertEqual(result["candidates"], [])
        self.assertEqual(result["diagnostic"], "ssc_dynamic_source_unverified")

    def test_failure_report(self):
        def fail(source):
            raise URLError("offline")
        result = scan_source(SOURCE, fetch=fail)
        self.assertEqual(result["status"], "failed")
        self.assertEqual(result["error"], "URLError")

    def test_unregistered_source_rejected_before_network(self):
        with patch("apps.portal.notification_discovery.build_opener") as opener:
            with self.assertRaises(ValueError):
                fetch_source(replace(SOURCE, url="https://example.org"))
            opener.assert_not_called()

    def test_redirect_disabled(self):
        self.assertIsNone(NoRedirect().redirect_request(None, None, 302, "", {}, "https://example.org"))

    def test_bounded_html_fetch(self):
        for content_type, data, valid in (
            ("text/html; charset=utf-8", b"<html></html>", True),
            ("application/pdf", b"PDF", False),
            ("text/html", b"x" * (MAX_BYTES + 1), False),
        ):
            with self.subTest(content_type=content_type, valid=valid):
                response = BytesIO(data)
                response.headers = Message()
                response.headers["Content-Type"] = content_type
                with patch("apps.portal.notification_discovery.build_opener") as opener:
                    opener.return_value.open.return_value = response
                    if valid:
                        self.assertEqual(fetch_source(SOURCE), "<html></html>")
                    else:
                        with self.assertRaises(ValueError):
                            fetch_source(SOURCE)

    def test_source_specific_filters(self):
        maha = next(source for source in SOURCES if source.key == "mahadbt")
        candidates, _ = parse_notices(maha, """
            <a href="/files/manual.pdf">Scholarship user manual</a>
            <a href="/files/report.pdf">Annual report</a>
            <a href="/files/notice.pdf">Scholarship application extension notice</a>
        """)
        self.assertEqual(len(candidates), 1)
        self.assertEqual(candidates[0].possible_categories, ("schemes",))

    def test_ibps_category_priority(self):
        ibps = next(source for source in SOURCES if source.key == "ibps")
        candidates, _ = parse_notices(ibps, """
            <a href="/notice-1.pdf">CRP Preliminary Examination Call Letter</a>
            <a href="/notice-2.pdf">CRP Examination Result</a>
            <a href="/notice-3.pdf">CRP Recruitment Notification</a>
            <a href="/notice-4.pdf">Notification on fraudulent websites</a>
        """)
        self.assertEqual([item.possible_categories for item in candidates],
                         [("admit-cards",), ("results",), ("jobs",)])

    def test_historical_filter_preserves_undated_and_amendments(self):
        parser = parse_source_html(SOURCE, """
            <a href="/old.pdf">Recruitment notice published 2024-01-01</a>
            <a href="/new.pdf">Recruitment notice published 2026-12-01</a>
            <a href="/correction.pdf">Corrigendum issued 2024-01-01</a>
            <a href="/exam.pdf">2024 Examination Result</a>
            <a href="/invalid.pdf">Notice issued 2024-02-31</a>
            <a href="/manual.pdf">User manual</a>
        """, today=date(2026, 12, 16))
        self.assertEqual(parser.historical, 1)
        self.assertEqual(parser.filtered, 1)
        self.assertEqual(len(parser.candidates), 4)

    def test_mahadbt_citizen_charter_is_not_a_notice(self):
        maha = next(source for source in SOURCES if source.key == "mahadbt")
        parser = parse_source_html(maha, """
            <a href="/Home/CitizenCharterPDF/Animal Husbandry_merged.pdf">Scheme information</a>
            <a href="/notice.pdf">Scholarship extension notice</a>
        """)
        self.assertEqual(len(parser.candidates), 1)
        self.assertEqual(parser.filtered, 1)

    def test_expanded_source_filters_and_categories(self):
        rrb = next(source for source in SOURCES if source.key == "rrb-chandigarh")
        candidates, _ = parse_notices(rrb, """
            <a href="/misc.pdf">About our board</a>
            <a href="/jobs.pdf">Centralised Employment Notice 01/2026</a>
            <a href="/city.pdf">Exam city intimation slip</a>
            <a href="/score.pdf">CBT score card</a>
            <a href="/schedule.pdf">CBT examination timetable</a>
        """)
        self.assertEqual([item.possible_categories for item in candidates],
                         [("jobs",), ("admit-cards",), ("results",), ("exams",)])

    def test_dedicated_result_source_filters_navigation(self):
        source = next(source for source in SOURCES if source.key == "upsc-written")
        candidates, _ = parse_notices(source, """
            <a href="/archive/">Results archive</a>
            <a href="/calendar/">Examination calendar</a>
            <a href="/result.pdf">Written result for examination</a>
        """)
        self.assertEqual(len(candidates), 1)
        self.assertEqual(candidates[0].possible_categories, ("results",))

    def test_safe_failure_diagnostics(self):
        self.assertEqual(failure_diagnostic(ValueError("Expected HTML")), "unexpected_content_type")
        self.assertEqual(failure_diagnostic(ValueError("Response exceeds size limit")), "html_size_limit_exceeded")
        self.assertEqual(failure_diagnostic(URLError(TimeoutError())), "connection_or_read_timeout")
        self.assertEqual(failure_diagnostic(HTTPError("https://ssc.gov.in/", 302, "", {}, None)), "http_status_302")
        self.assertEqual(failure_diagnostic(URLError("private detail")), "network_or_response_failure")

    def test_bounded_compressed_html(self):
        html = b"<html>Recruitment notice</html>"
        for encoding, raw in (("gzip", gzip.compress(html)), ("deflate", zlib.compress(html))):
            with self.subTest(encoding=encoding):
                self.assertEqual(decode_html_body(raw, encoding), html)
                response = BytesIO(raw)
                response.headers = Message()
                response.headers["Content-Type"] = "text/html; charset=utf-8"
                response.headers["Content-Encoding"] = encoding
                with patch("apps.portal.notification_discovery.build_opener") as opener:
                    opener.return_value.open.return_value = response
                    self.assertEqual(fetch_source(SOURCE), html.decode())

    def test_reject_unsafe_compressed_html(self):
        cases = (
            (gzip.compress(b"x" * (MAX_BYTES + 1)), "gzip", "Response exceeds size limit"),
            (gzip.compress(b"hello")[:-1], "gzip", "Invalid compressed HTML"),
            (gzip.compress(b"hello") + b"junk", "gzip", "Invalid compressed HTML"),
            (b"invalid", "deflate", "Invalid compressed HTML"),
            (b"unsupported", "br", "Unsupported content encoding"),
        )
        for raw, encoding, message in cases:
            with self.subTest(encoding=encoding, message=message), self.assertRaisesRegex(ValueError, message):
                decode_html_body(raw, encoding)

    def test_central_railway_document_suffix(self):
        source = next(source for source in SOURCES if source.key == "rrb-central")
        candidates, _ = parse_notices(source, """
            <a href="/-/image/123CEN.pdf/examsDocuments">Centralised Employment Notice 08/2026</a>
            <a href="/-/image/124Result.pdf/examsDocuments">CBT Result</a>
            <a href="https://example.org/notice.pdf">Recruitment notice</a>
        """)
        self.assertEqual(len(candidates), 2)
        self.assertEqual([item.document_type for item in candidates], ["pdf", "pdf"])
        self.assertEqual([item.possible_categories for item in candidates], [("jobs",), ("results",)])

    def test_maharashtra_recruitment_title_categories(self):
        source = next(source for source in SOURCES if source.key == "maha-nhm")
        candidates, _ = parse_notices(source, """
            <a href="/en/notice/1/">Walk-in interview for contractual posts</a>
            <a href="/en/notice/2/">Category-wise selection list</a>
            <a href="/en/notice/3/">Document verification schedule</a>
            <a href="/en/notice/4/">Tender for procurement</a>
        """)
        self.assertEqual([item.possible_categories for item in candidates],
                         [("jobs",), ("results",), ("exams",)])

    def test_nic_recruitment_table_cdn_pdf(self):
        source = next(source for source in SOURCES if source.key == "maha-nhm")
        candidates, _ = parse_notices(source, """
            <table><tr><th>Title</th><th>File</th></tr>
            <tr><td>1</td><td>Advertisement for contractual posts</td><td>15/12/2026</td>
            <td><a href="https://cdnbbsr.s3waas.gov.in/files/notice.pdf">View</a></td></tr>
            <tr><td>2</td><td>Selection list for recruitment</td>
            <td><a href="https://cdn.s3waas.gov.in/files/results.pdf">Download (1 MB)</a></td></tr>
            <tr><td>3</td><td>Recruitment notice</td>
            <td><a href="https://example.org/notice.pdf">View</a></td></tr></table>
        """)
        self.assertEqual([item.title for item in candidates],
                         ["Advertisement for contractual posts", "Selection list for recruitment"])
        self.assertEqual([item.possible_categories for item in candidates], [("jobs",), ("results",)])

    def test_external_document_scope(self):
        source = next(source for source in SOURCES if source.key == "maha-nhm")
        for href in (
            "http://cdnbbsr.s3waas.gov.in/a.pdf",
            "https://cdnbbsr.s3waas.gov.in.example.org/a.pdf",
            "https://user@cdnbbsr.s3waas.gov.in/a.pdf",
            "https://cdnbbsr.s3waas.gov.in:8080/a.pdf",
            "https://cdnbbsr.s3waas.gov.in/a.html",
        ):
            with self.subTest(href=href):
                self.assertIsNone(source_document_link(source, href))
        self.assertIsNone(source_document_link(SOURCE, "https://cdnbbsr.s3waas.gov.in/a.pdf"))

    def test_rrb_empty_page_diagnostic(self):
        source = next(source for source in SOURCES if source.key == "rrb-central")
        self.assertEqual(scan_source(source, fetch=lambda source: "")["diagnostic"],
                         "rrb_dynamic_source_unverified")

    def test_ssc_regional_notice_categories(self):
        source = next(source for source in SOURCES if source.key == "ssc-western")
        candidates, _ = parse_notices(source, """
            <a href="/noticeboard/eligible.pdf">Provisionally Eligible List for Recruitment WR123</a>
            <a href="/noticeboard/rejected.pdf">Rejection List of Candidates for Recruitment WR124</a>
            <a href="/noticeboard/test.pdf">Skill Test of WR125</a>
            <a href="/noticeboard/card.pdf">Admit Card for Skill Test WR126</a>
            <a href="/noticeboard/tender.pdf">Tender for procurement</a>
        """)
        self.assertEqual([item.possible_categories for item in candidates],
                         [("results",), ("results",), ("exams",), ("admit-cards",)])

    def test_candidate_continuation_and_duplicates(self):
        html = "".join(f'<a href="/notice/{i}.pdf">Notice {i}</a>' for i in range(205))
        html += '<a href="/notice/0.pdf">Duplicate notice</a>'
        first = scan_source(SOURCE, fetch=lambda source: html)
        second = scan_source(SOURCE, fetch=lambda source: html, offset=first["next_offset"])
        third = scan_source(SOURCE, fetch=lambda source: html, offset=second["next_offset"])
        self.assertEqual([len(batch["candidates"]) for batch in (first, second, third)], [100, 100, 5])
        self.assertEqual(len({item.url for batch in (first, second, third) for item in batch["candidates"]}), 205)
        self.assertIsNone(third["next_offset"])

    def test_explicit_indian_publication_dates(self):
        parser = parse_source_html(SOURCE, """
            <a href="/old.pdf">Recruitment notice published on 15/12/2024</a>
            <a href="/old2.pdf">Recruitment notice issued 15-12-2024</a>
            <a href="/new.pdf">Recruitment notice posted 15/12/2026</a>
            <a href="/exam.pdf">Exam date 15/12/2024</a>
            <a href="/amend.pdf">Corrigendum issued 15/12/2024</a>
            <a href="/invalid.pdf">Recruitment notice issued 31/02/2024</a>
        """, today=date(2026, 12, 16))
        self.assertEqual(parser.historical, 2)
        self.assertEqual(len(parser.candidates), 4)

    def test_candidate_offset_independent_of_html_parser_position(self):
        html = '<div>Heading</div>\n<a href="/one.pdf">Recruitment notice one</a>\n<a href="/two.pdf">Recruitment notice two</a>'
        first = parse_source_html(SOURCE, html)
        second = parse_source_html(SOURCE, html, offset=1)
        self.assertEqual(len(first.candidates), 2)
        self.assertEqual([item.url for item in second.candidates], ["https://ssc.gov.in/two.pdf"])
        self.assertEqual(second.skipped, 1)
        with self.assertRaisesRegex(ValueError, "Invalid candidate offset"):
            parse_source_html(SOURCE, html, offset=None)
