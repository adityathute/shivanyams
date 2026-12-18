# Portal-local staff roles

Existing profiles migrate to Custom, retaining configured grants and categories. New profiles remain inactive with no grants. Presets populate explicit permissions; the server enforces the selected role ceiling. Custom supports existing individual grants. Categories remain explicitly assigned.

Main Admin is an Auth-managed administrator boundary, not an assignable portal role. The existing Auth admin check is unchanged; this migration does not distinguish a unique owner among existing Auth administrators.

Administrator and Manager are delegated content-workspace roles, not Auth administrators: no staff configuration, approval, publishing or other Admin APIs. SEO Manager is reserved with no SEO-specific grant until scoped endpoints are implemented. Viewer and Family Member have no write or export grants, and retain existing active-staff read scope in assigned categories; no special family relationship data is stored. Statistics has aggregate website and post statistics grants. Role selection never activates unimplemented permissions. Further delegated features require explicit backend authorization and regression tests.

Run migration and all staff tests in development before any production release.
