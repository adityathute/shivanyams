# Admin statistics detailed records (Step 3)

The existing eighteen record routes now support server-side search, sorting, filters and pagination.
The API returns total (matching filtered records) and scope_total (the exact
parent scope before search/filter). For unfiltered primary record pages this is
the same metric definition as the dashboard. Nested record scopes have their
own totals. Date windows and resolved visitor scopes retain the dashboard cutoff.

Query parameters: q (max 200 chars), sort (newest/oldest; visitor view counts;
tag count/name), metric-specific device, language, visitor_type, view_type,
category, answered, target, status and channel. Visitor filters use the latest
recorded device/language in the selected scope. Event searches use recorded
fields and verified account matches. Nested histories accept visitor_id, path,
post_id, comment_id, tag. Tags use normalized casefolded inventory; tag details
list matching posts, not individual tag occurrences. Comment drilldowns list
direct replies and reactions/reports for the selected comment.

The separate Auth account directory remains provider-paginated: Auth does not
offer account search/sort or registration-date filtering through its existing
endpoint. No fake counts or client-page-only filtering are used.

All tables are read-only, admin-authorized and responsive. No public site,
database migration, SDK or Auth repository changes. Browser testing remains
part of final verification.
