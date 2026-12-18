# Manage Site role-based access — planned phase

Existing Staff grants remain authoritative. This phase is intentionally separate from table styling and does not activate any role or permission.

Proposed presets (subject to final access matrix):
- Main Admin / owner: protected existing administrator authority; never assignable through ordinary staff management.
- Administrator: delegated site administration, only explicitly approved capabilities.
- Manager: assigned team/content oversight; no owner privileges or implicit access to sensitive account data.
- Post Editor: assigned categories and authorized create/edit/import/submit/export operations.
- SEO: explicitly scoped SEO review and correction permissions.
- Statistics: read-only approved aggregate metrics; no private visitor or account records by default.
- Viewer / Family Member: read-only approved views; no content edits, exports, moderation, permissions or publishing.

Implement server-enforced capability mapping, category/ownership restrictions, safe default migration for existing staff, explicit permission overrides, role assignment restrictions, auditing, revocation, and negative authorization tests. Separate portal-local role labels from Auth administrator claims. Design role management using existing Admin components. Do not enable unimplemented capabilities merely by assigning a preset. No production changes until comprehensive verification.

Roadmap: after Admin Staff management and before remaining Staff feature integration, add a dedicated role-based access implementation step. Final testing includes every role and direct API access.
