# Content automation V2 readiness

Development milestone 8: database-backed tests cover candidate deduplication, mocked PDF processing and AI assembly, unchanged/changed fingerprints, stale review packages, and retention preview/apply. No production activation.

Run from backend: python manage.py test apps.portal.tests.test_notification_integration -v 2
Run python manage.py notification_resource_audit locally for table allocation and logical evidence bytes. The audit scans evidence for size and is intended for occasional manual use, not frequent polling. It does not reveal API keys or contact providers.

Production blockers:
- Verify live source coverage, especially SSC dynamic pages and additional sources for all six categories.
- Configure and test a paid AI provider only after explicit approval; verify factual and multilingual quality manually.
- Test real PDF extraction, untrusted parser isolation and resource limits on the target environment.
- Measure actual CPU, RAM, disk and database growth; retention is manual and protects pending records, so total storage is not hard-capped.
- Test the admin import/review/publish workflow end to end; generated packages are not automatically saved or imported, and revision verification is not a global import gate.
- Repeated AI calls can still incur costs. No persistent AI cache or automatic scheduling of PDF/AI stages.
- Review privacy of source documents before transmitting text to a provider.
- Verify CI and backups, then obtain explicit production deployment approval.

The eight development milestones do not establish production readiness. Keep scheduled collection and AI disabled until approved. No new containers or dependencies.
