# File Location: shivanyams/backend/apps/portal/visitor_analytics.py
# References: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2), read-only.
# Repository Commit: d613340b91c030a8f7082824dc21d13c0e7b9cc6
# Cleanup Status: Cleanup Pending
# Cleanup Info: Admin-only event identity grouping; UI/SDK/custom/CSS: 0. Runtime tests pending.

"""Preserve event snapshots; resolve anonymous browser history only for unambiguous accounts."""

import hashlib
from collections import defaultdict
from functools import lru_cache

from django.db.models import Count, Max, Min, Q

from .models import PostView, WebsiteView, WebsiteVisitor


def browser_key(visitor_id):
    return "anon-client:" + hashlib.sha256(visitor_id.encode("utf-8")).hexdigest()


def account_key(auth_id):
    return "user:" + hashlib.sha256(auth_id.encode("utf-8")).hexdigest()


class VisitorAnalytics:
    """Resolve browser ownership from verified event identities, never IP alone."""

    def __init__(self, upper=None):
        self.upper = upper
        # Bounded, request-local memoization; no visitor IDs shared across requests.
        self._browser_key = lru_cache(maxsize=8192)(browser_key)
        self._account_key = lru_cache(maxsize=8192)(account_key)
        self.owners = defaultdict(set)
        self.post_browsers = defaultdict(set)
        self.legacy_browsers = defaultdict(set)
        self.account_ids = {}
        post_events = PostView.objects.all()
        web_events = WebsiteView.objects.all()
        if upper is not None:
            post_events = post_events.filter(viewed_at__lt=upper)
            web_events = web_events.filter(viewed_at__lt=upper)
        self.post_pairs = list(post_events.order_by().values_list(
            "visitor__visitor_id", "auth_user_id",
        ).distinct())
        self.website_pairs = list(web_events.order_by().values_list(
            "browser_key", "visitor__visitor_id", "auth_user_id",
        ).distinct())
        for raw, auth in self.post_pairs:
            key = self._browser_key(raw)
            self.post_browsers[key].add(raw)
            self._register(key, auth)
        for stored, raw, auth in self.website_pairs:
            key = self.web_browser(stored, raw, auth)
            if not stored and key:
                self.legacy_browsers[key].add(raw)
            self._register(key, auth)

    def web_browser(self, stored, raw, auth):
        if stored:
            return stored
        if raw.startswith("anon-client:"):
            return raw
        # Older anonymous rows may have stored the original browser ID.
        return self._browser_key(raw) if not auth else ""

    def _register(self, key, auth):
        if auth:
            self.account_ids[self._account_key(auth)] = auth
            if key:
                self.owners[key].add(auth)

    def identity(self, key, auth):
        if auth:
            return self._account_key(auth), auth
        owners = self.owners.get(key, set())
        if len(owners) == 1:
            owner = next(iter(owners))
            return self._account_key(owner), owner
        return key, ""

    def identity_keys(self, post=False):
        """Distinct resolved identities within a single event source."""
        if post:
            return {self.identity(self._browser_key(raw), auth)[0] for raw, auth in self.post_pairs}
        return {
            self.identity(self.web_browser(stored, raw, auth), auth)[0]
            for stored, raw, auth in self.website_pairs
        }

    def count(self, post=False):
        return len(self.identity_keys(post=post))

    def combined_count(self):
        """Count the union, never add website and post visitor counts."""
        return len(self.identity_keys() | self.identity_keys(post=True))

    def post_identity_counts(self):
        """Resolve each post's distinct identities using site-wide ownership evidence."""
        grouped = defaultdict(set)
        pairs = PostView.objects.order_by().values_list(
            "post_id", "visitor__visitor_id", "auth_user_id",
        ).distinct()
        for post_id, raw, auth in pairs.iterator(chunk_size=2000):
            grouped[post_id].add(self.identity(self._browser_key(raw), auth)[0])
        return {post_id: len(keys) for post_id, keys in grouped.items()}

    def website_page_identity_counts(self):
        """Use the same resolved identities for each public page and its history."""
        grouped = defaultdict(set)
        pairs = WebsiteView.objects.order_by().values_list(
            "path", "browser_key", "visitor__visitor_id", "auth_user_id",
        ).distinct()
        for path, stored, raw, auth in pairs.iterator(chunk_size=2000):
            grouped[path].add(self.identity(self.web_browser(stored, raw, auth), auth)[0])
        return {path: len(keys) for path, keys in grouped.items()}

    def window_identity_keys(self, lower, upper, post=False):
        """Reuse ownership-snapshot pairs for the exact unrestricted time window."""
        if lower is None and upper == self.upper:
            return self.identity_keys(post=post)
        events = (PostView if post else WebsiteView).objects.all()
        if lower is not None:
            events = events.filter(viewed_at__gte=lower)
        if upper is not None:
            events = events.filter(viewed_at__lt=upper)
        return self.event_identity_keys(events, post=post)

    def event_identity_keys(self, events, post=False):
        """Resolve distinct identities in an explicitly scoped event queryset."""
        # A PostgreSQL server-side cursor can choose a first-row-oriented plan.
        # These DISTINCT results are consumed in full; use the normal cursor path.
        if post:
            pairs = events.order_by().values_list("visitor__visitor_id", "auth_user_id").distinct()
            return {self.identity(self._browser_key(raw), auth)[0] for raw, auth in pairs}
        pairs = events.order_by().values_list("browser_key", "visitor__visitor_id", "auth_user_id").distinct()
        return {self.identity(self.web_browser(stored, raw, auth), auth)[0] for stored, raw, auth in pairs}

    def event_identity_count(self, events, post=False):
        return len(self.event_identity_keys(events, post=post))

    def users_count(self):
        return len({auth for _, _, auth in self.website_pairs if auth})

    def event_query(self, key, post=False):
        auth = self.account_ids.get(key)
        if not auth:
            # Compatibility for historical raw visitor IDs in admin actions.
            if not key.startswith(("anon-client:", "user:")):
                key = self._browser_key(key)
            key, auth = self.identity(key, "")
        browsers = {browser for browser, owners in self.owners.items()
                    if auth and owners == {auth}} if auth else {key}
        query = Q(auth_user_id=auth) if auth else Q(pk__in=[])
        if post:
            raw_ids = {raw for browser in browsers for raw in self.post_browsers.get(browser, ())}
            query |= Q(auth_user_id="", visitor__visitor_id__in=raw_ids)
            return PostView.objects.filter(query)
        legacy = {raw for browser in browsers for raw in self.legacy_browsers.get(browser, ())}
        query |= Q(auth_user_id="") & (
            Q(browser_key__in=browsers) | Q(browser_key="", visitor__visitor_id__in=legacy)
        )
        return WebsiteView.objects.filter(query)

    def registered_website_events(self):
        """Same resolved account definition as event_identity_keys, for exact view drilldowns."""
        browsers = {browser for browser, owners in self.owners.items() if len(owners) == 1}
        legacy = {raw for browser in browsers for raw in self.legacy_browsers.get(browser, ())}
        return ~Q(auth_user_id="") | (Q(auth_user_id="") & (
            Q(browser_key__in=browsers) | Q(browser_key="", visitor__visitor_id__in=legacy)
        ))

    def profiles(self, auth_ids):
        profiles = {}
        for visitor in WebsiteVisitor.objects.filter(auth_user_id__in=auth_ids).only("auth_user_id", "full_name", "browser", "last_seen_at").order_by("-last_seen_at").iterator(chunk_size=2000):
            profiles.setdefault(visitor.auth_user_id, visitor)
        return profiles

    def rows(self, post=False, selected=None, *, events=None):
        # Aggregate per browser/account/page in SQL, rather than loading every event.
        model = PostView if post else WebsiteView
        if events is None:
            events = self.event_query(selected, post) if selected else model.objects.all()
        dimensions = ["visitor__visitor_id", "auth_user_id"]
        dimensions += ["post_id", "post__slug", "post__category__slug"] if post else ["browser_key", "path"]
        aggregates = events.order_by().values(*dimensions).annotate(
            total_views=Count("pk"), first_seen=Min("viewed_at"),
            last_seen=Max("viewed_at"), latest_id=Max("pk"),
        )
        grouped = {}
        for entry in aggregates.iterator(chunk_size=2000):
            raw = entry["visitor__visitor_id"]
            auth = entry["auth_user_id"]
            browser = self._browser_key(raw) if post else self.web_browser(entry["browser_key"], raw, auth)
            key, owner = self.identity(browser, auth)
            row = grouped.setdefault(key, {
                "visitor_id": key, "auth_user_id": owner,
                "visitor_type": "user" if owner else "anonymous",
                "first_seen": entry["first_seen"], "last_seen": entry["last_seen"],
                "total_views": 0, "pages": {}, "latest_id": entry["latest_id"],
            })
            row["first_seen"] = min(row["first_seen"], entry["first_seen"])
            if entry["last_seen"] > row["last_seen"] or (
                entry["last_seen"] == row["last_seen"] and entry["latest_id"] > row["latest_id"]
            ):
                row["last_seen"] = entry["last_seen"]
                row["latest_id"] = entry["latest_id"]
            row["total_views"] += entry["total_views"]
            path = (f'/{entry["post__category__slug"]}/{entry["post__slug"]}'
                    if post else entry["path"])
            page = row["pages"].setdefault(path, {"path": path, "views": 0, "last_viewed": entry["last_seen"]})
            page["views"] += entry["total_views"]
            page["last_viewed"] = max(page["last_viewed"], entry["last_seen"])
        rows = sorted(grouped.values(), key=lambda row: (row["last_seen"], row["visitor_id"]), reverse=True)
        fields = ("pk", "ip_address", "device", "language") + (() if post else ("browser",))
        latest = model.objects.only(*fields).in_bulk([row["latest_id"] for row in rows])
        profiles = self.profiles({row["auth_user_id"] for row in rows if row["auth_user_id"]})
        for row in rows:
            event = latest[row.pop("latest_id")]
            profile = profiles.get(row["auth_user_id"])
            row.update(
                full_name=profile.full_name if profile else "",
                ip_address=event.ip_address,
                browser=(profile.browser if profile else "Unknown") if post else event.browser,
                device=event.device, language=event.language,
                last_viewed=row["last_seen"], total_pages=len(row["pages"]),
                post_history=post,
            )
            row["pages"] = sorted(row["pages"].values(), key=lambda page: (-page["views"], page["path"]))
        return rows

    def event_row(self, event, post=False):
        raw = event.visitor.visitor_id
        browser = self._browser_key(raw) if post else self.web_browser(event.browser_key, raw, event.auth_user_id)
        key, auth = self.identity(browser, event.auth_user_id)
        return {
            "visitor_id": key, "auth_user_id": auth,
            "visitor_type": "user" if auth else "anonymous",
            "full_name": "" if post or not event.auth_user_id else event.full_name,
            "ip_address": event.ip_address,
            "browser": "Unknown" if post else event.browser,
            "device": event.device, "language": event.language,
            "viewed_at": event.viewed_at, "referrer_url": event.referrer_url,
            "attribution": event.attribution,
            "post_history": post,
            **({"view_type": event.view_type} if post else {}),
        }

    def event_rows(self, events, post=False):
        rows = [self.event_row(event, post) for event in events]
        profiles = self.profiles({row["auth_user_id"] for row in rows if row["auth_user_id"]})
        for row in rows:
            profile = profiles.get(row["auth_user_id"])
            if profile:
                row["full_name"] = profile.full_name or row["full_name"]
                if post:
                    row["browser"] = profile.browser
        return rows
