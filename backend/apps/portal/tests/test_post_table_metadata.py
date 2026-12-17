from django.test import SimpleTestCase

from apps.portal.post_table_metadata import score_document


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
        self.assertEqual(score_document("guides", document), 100)
        self.assertEqual(score_document("guides", {"title_en": "Short", "slug": "short"}), 10)

    def test_video_and_tool_category_specific_checks(self):
        video = {"slug": "video", "summary_en": "Helpful tutorial", "video_details": {"video_url": "https://youtu.be/dQw4w9WgXcQ"}}
        self.assertEqual(score_document("videos", video), 40)
        tool = {"slug": "age-calculator", "summary_en": "Calculate age", "tool_details": {"tool_key": "age", "tool_type": "calculator"}}
        self.assertEqual(score_document("tools", tool), 30)
