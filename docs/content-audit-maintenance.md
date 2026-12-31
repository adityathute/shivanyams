# Incremental content audit maintenance

Run from the Django backend with its configured environment:

`python manage.py maintain_content_audit --index-limit 25 --audit-limit 5`

This PostgreSQL-only bounded pass reconciles obsolete and stale published fingerprints before recalculating affected or missing individual evidence. A session advisory lock prevents overlapping instances of this command. It does not run the full catalogue audit, change published content, or deploy anything. Schedule externally only after local resource and regression testing and owner approval. Start with a 15-minute cadence and measure execution time and DB load; reduce the batch size if necessary. Bulk changes must update the post revision timestamp; related-only mutations that bypass revision updates still need explicit invalidation. The independent manual commands are not covered by this maintenance lock. No automatic scheduler is installed by this change.

The portal serializer already updates the parent revision within its atomic nested writes. Bulk tag edits already set updated_at explicitly. Standalone Django admin content detail edits now touch the parent revision; physical post deletion invalidates fingerprint neighbours before cascade. Arbitrary SQL, direct ORM related writes outside these paths, and changes to global category or corpus properties still require explicit reconciliation.

Maintenance now uses a bounded, per-run candidate signature cache (256 revision-keyed entries) and a 60-second default soft time budget (`--time-budget 5–240`). The budget stops starting new items, not an already-running database query or document comparison. Existing fingerprints and persisted scoring result versions are unchanged. Benchmark before adjusting the limits.
