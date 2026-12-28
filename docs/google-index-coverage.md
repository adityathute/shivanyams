# Google page indexing totals

The Search Console API supplies URL-level inspection, not the sitewide Page indexing report. Do not infer coverage from published posts, search clicks, or homepage inspection.

In Admin > SEO > Google page indexing, select the configured Search Console property in Google, open Pages, choose All known pages, and enter the report date, Indexed and Not indexed totals exactly as reported. The dashboard uses this saved manual snapshot. Its date and source remain separate from the finalized 30-day Search Analytics report. A valid zero is displayed as zero; a missing report is unavailable. Not indexed includes legitimate exclusions.

The existing admin-only SEO endpoint stores the bounded snapshot in SeoMeasurement. No migration, new Google requests, bulk URL inspections or scheduled tasks. Counts are cached for 60 seconds; the summary retains its existing 60-second cache. The previous report is retained and older reports cannot replace a newer date. No production data is entered automatically.

Verify with `python manage.py test apps.portal.tests.test_index_coverage apps.portal.tests.test_seo_measurements apps.portal.tests.test_admin_command_summary`.
