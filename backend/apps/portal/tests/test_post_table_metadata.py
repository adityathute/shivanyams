from django.test import SimpleTestCase

from apps.portal.post_table_metadata import audit_document, score_document


class PostTableMetadataTests(SimpleTestCase):
    def test_complete_english_checklist(self):
        document = {
            "title_en": "Income Certificate Application Guide",
            "slug": "income-certificate",
            "summary_en": ("Income Certificate application guide with the required documents, "
                           "eligibility, online registration process, application status and official links."),
            "body_en": "Income Certificate application instructions",
            "meta_keywords": ["Income Certificate", "Documents"],
            "featured_image_url": "https://example.com/image.jpg",
            "important_links": [{"name_en": "Official application", "url": "https://example.com", "is_active": True}],
        }
        self.assertEqual(score_document("guides", document), 87)
        self.assertEqual(score_document("guides", {"title_en": "Short", "slug": "short"}), 16)

    def test_video_and_tool_category_specific_checks(self):
        video = {"slug": "video", "summary_en": "Helpful tutorial", "video_details": {"video_url": "https://youtu.be/dQw4w9WgXcQ"}}
        self.assertEqual(score_document("videos", video), 55)
        tool = {"slug": "age-calculator", "summary_en": "Calculate age", "tool_details": {"tool_key": "age", "tool_type": "calculator"}}
        self.assertEqual(score_document("tools", tool), 48)

    def test_audit_and_table_share_score(self):
        document = {"title_en": "Income certificate", "slug": "income-certificate", "_saved_canonical": True}
        report = audit_document("guides", document)
        self.assertEqual(len(report["rows"]), 40)
        self.assertEqual(report["score"], score_document("guides", document))
        self.assertTrue(any(row["status"] == "not verified" for row in report["rows"]))
        self.assertLess(report["coverage"], 100)


    def test_effective_metadata_matches_audited_values(self):
        document = {
            "title_en": "Actual post title",
            "meta_title_en": "Custom search title | SHIVANYAMS",
            "summary_en": "Post summary",
            "meta_description_en": "Custom search description",
        }
        report = audit_document("jobs", document)
        self.assertEqual(report["effective_title"], "Custom search title")
        self.assertEqual(report["title_source"], "meta_title_en")
        self.assertEqual(report["effective_description"], "Custom search description")
        self.assertEqual(report["description_source"], "meta_description_en")
        document["meta_title_en"] = " "
        report = audit_document("jobs", document)
        self.assertEqual(report["effective_title"], "Actual post title")
        self.assertEqual(report["title_source"], "title_en")

    def test_localized_metadata_fallback_matches_audit(self):
        report = audit_document("guides", {"meta_title_en": "English SEO title", "title_mr": "मराठी शीर्षक"}, "mr")
        self.assertEqual(report["effective_title"], "मराठी शीर्षक")
        self.assertEqual(report["title_source"], "title_mr")
        report = audit_document("guides", {"meta_title_en": "English SEO title"}, "mr")
        self.assertEqual(report["effective_title"], "English SEO title")
        self.assertEqual(report["title_source"], "meta_title_en")
