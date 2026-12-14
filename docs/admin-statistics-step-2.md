# Admin statistics workspace (Step 2)

- Separate authorized workspace, not the legacy admin dashboard.
- URL-based section and period navigation; all eight main cards and fourteen
  additional cards; all eighteen record metrics in the record directory.
- Record links use the exact displayed dashboard period and cutoff. Links are
  disabled while showing a fallback period. Current snapshots remain live.
- Anonymous and recent-activity cards use explicitly filtered record scopes.
- New record routes use the Step 1 paginated API; Auth account directory uses
  its separate endpoint. The shared basic record table is a foundation for
  Step 3's metric-specific filters, nested histories and richer details.
- Auth-only account totals are unavailable if the Auth service denies access.
  Registration counts still need an authoritative date-filtered endpoint.
- Account-scoped aggregate session cache; no record rows or Auth account
  directory data is written to browser storage.
- Only initial or uncached statistics and explicitly requested record pages
  participate in the existing loader via aria-busy. Background refreshes do
  not mark the dashboard busy.
- CSS is scoped to the Statistics workspace. Public portal, general admin,
  database models, SDK and Auth repositories are unchanged.
