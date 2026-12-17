# Content Revision System V2 — Phase 1

Existing PostVersion and StaffSubmission records remain the storage foundation. New staff revisions record their exact base document; each event retains it. New administrator drafts record their published base snapshot sequence. Legacy bases remain null rather than guessing. Saved labels and existing audit history are unchanged.

The shared counter still allocates per existing post under its row lock, with .99 rollover. Publication rejects labels not newer than the active live snapshot. Identical admin publication retries may return the active publication without appending another event. The admin save API accepts an optional If-Revision sequence header; editor integration is deferred. Staff already use their workflow revision guard.

Phase 2 must implement three-way merge, preservation and explicit resolution of competing drafts, stale approval invalidation, and safe handling of unknown legacy bases. Restore-as-new-draft, full cross-author private admin branches and client concurrency integration are not yet implemented. No production deployment. Full suite planned after phase 6.
