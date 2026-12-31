# Staff welcome and v1.4.0 celebration

The shared website layout uses the private staff/access/ response to show Manage Site navigation and the welcome on any website page, including public routes and staff routes. Only an active verified staff account receives the welcome_pending flag and its configured display name. Guests, administrators and ineligible accounts do not receive the welcome. The staff dashboard returns the same pending calculation for compatibility.

## One-time v1.4.0 release celebration

Migration 0096 adds a separate nullable welcome_v140_completed_at timestamp. It does not modify or clear existing welcome_completed_at timestamps. After deploying the v1.4.0 backend and applying the migration, eligible existing staff who already completed onboarding receive the upgraded celebration on their next website visit. New staff acknowledge their original onboarding and the v1.4.0 celebration together, with one popup. Ineligible staff cannot receive or acknowledge it; if they become eligible later and have not acknowledged the release, they see it once then.

The campaign is explicitly fixed to v1.4.0 and is not calculated from the current package version. Keep the completed marker and rule in later releases; do not reset or bump it automatically. Local development uses the same rule with its own database. Production is unaffected until deployment. Apply migration 0096 before starting the updated API. No manual reset of staff data is needed.

The authenticated account acknowledges via POST staff/welcome/ with an empty JSON object. A locked, idempotent update sets missing completion timestamps without overwriting earlier ones. It cannot target other accounts. Configuration changes, deactivation, logout and reactivation do not reset completion. Completion is stored server-side across browsers and devices. The popup remains until acknowledgement succeeds. Simultaneously opened tabs may already have displayed the welcome before acknowledgement; later access fetches suppress it. Administrator Preview Welcome and Replay celebration do not call the acknowledgement API.

## Navigation and accessibility

After successful acknowledgement, Get Started navigates to /staff (Manage Site). The shared layout withholds all /staff and /staff/* page content until the authenticated non-admin account receives a positive staff/access/ check for the current route. Guests, administrators, unavailable or denied staff access are redirected to / with router.replace; backend staff APIs retain independent authorization. The gate is client-side and does not replace backend access control. The native dialog uses finite SVG/CSS fireworks, reduced-motion support, no sound and no new dependencies. Browser and real cookie-session verification remain necessary.
