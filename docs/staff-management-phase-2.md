# Staff management — phase 2

The /admin/staff page now provides actual registry management, creator history and configuration audit records. Add Staff uses the same paginated Auth account directory used by the backend to validate a registration. Select an existing active, email-verified non-admin account; additions are inactive by default. Editing an active configuration requires selecting the account on its current directory page again. Deactivation works without a directory lookup. The UI never grants publishing, approval, permanent deletion or staff-management capabilities.

The metrics count posts by original stored owner ID for all registered staff, including inactive staff; they are not live Auth account counts or revision contribution metrics. Creator rows include historical or unregistered IDs without assuming their current roles. Staff configuration changes appear in the Activity tab. No existing post rows, Auth accounts, or schema are changed in phase 2. The staff registry has no destructive delete action.

Staff editorial routes remain disabled. Review/approval workflow and per-object security must be complete before granting effective editorial access. Account-deletion integration, browser checks and complete regression testing remain release requirements.
