"""Allowlisted server-side search, ordering and record filters."""

from django.db.models import Q

from rest_framework.exceptions import ValidationError

from .admin_identity import enrich_admin_identities
from .models import AdminIdentity, NewsletterSubscription, Post

VISITORS = frozenset(("users", "website_visitors", "post_visitors"))
VIEWS = frozenset(("website_views", "post_views"))
TRAFFIC = VISITORS | VIEWS
POST_METRICS = frozenset(("post_views", "post_visitors", "questions", "edited", "drafts", "review",
                          "likes", "dislikes", "comments", "replies", "shares", "saved", "reports"))
POST_SEARCH = ("title_en", "title_mr", "title_hi", "slug")
SEARCH_FIELDS = {
    "question": ("question", "answer", "author_name", "user_auth_id"),
    "post_reaction": ("user_auth_id",),
    "comment_reaction": ("user_auth_id", "comment__content"),
    "comment": ("content", "author_name", "user_auth_id"),
    "share": ("channel", "visitor_id", "user_auth_id"),
    "saved": ("user_auth_id",),
    "post_report": ("reason", "details", "reporter_auth_id"),
    "comment_report": ("reason", "details", "reporter_auth_id", "comment__content"),
    "subscriber": ("email", "user_auth_id", "language"),
    "post": ("owner_auth_id", "status"),
}
FILTER_FIELDS = {
    "users": ("device", "language"),
    "website_visitors": ("device", "language", "visitor_type"),
    "post_visitors": ("device", "language", "visitor_type"),
    "website_views": ("device", "language"),
    "post_views": ("device", "language", "view_type", "category"),
    "questions": ("answered", "language", "category"),
    "edited": ("category",), "drafts": ("category",), "review": ("category",),
    "likes": ("target", "category"), "dislikes": ("target", "category"),
    "comments": ("status", "language", "category"), "replies": ("status", "language", "category"),
    "tags": (), "shares": ("channel", "category"), "saved": ("category",),
    "reports": ("target", "status", "category"), "subscribers": ("language",),
}


def post_prefix(source):
    if source == "post":
        return ""
    if source == "subscriber":
        return None
    return "comment__post__" if source.startswith("comment_") else "post__"


def text_query(fields, term):
    condition = Q(pk__in=[])
    for field in fields:
        condition |= Q(**{field + "__icontains": term})
    return condition


def matching_accounts(term):
    return AdminIdentity.objects.filter(Q(full_name__icontains=term) | Q(email__icontains=term)).values("auth_user_id")


def matching_subscribers(term):
    return NewsletterSubscription.objects.filter(email__icontains=term).exclude(user_auth_id="").values("user_auth_id")


class RecordFilters:
    def __init__(self, metric, params):
        self.metric = metric
        self.search = params.get("q", "").strip()
        self.tag = params.get("tag", "").strip()
        if len(self.search) > 200 or len(self.tag) > 100:
            raise ValidationError({"q": "Search must be at most 200 characters and tag at most 100."})
        if "tag" in params and (metric != "tags" or not self.tag):
            raise ValidationError({"tag": "A nonempty tag is only valid on tag records."})
        self.sort = params.get("sort", "count_desc" if metric == "tags" and not self.tag else "newest")
        allowed = {"newest", "oldest"}
        if metric in VISITORS:
            allowed |= {"views_desc", "views_asc"}
        if metric == "tags" and not self.tag:
            allowed = {"count_desc", "count_asc", "name_asc", "name_desc"}
        if self.sort not in allowed:
            raise ValidationError({"sort": "Invalid sort for this record type."})
        self.values = {}
        for field in ("device", "language", "visitor_type", "view_type", "category", "answered", "target", "status", "channel"):
            if field not in params:
                continue
            value = params[field].strip()
            if field not in FILTER_FIELDS[metric] or not value or len(value) > 100:
                raise ValidationError({field: "Invalid filter for this record type."})
            self.values[field] = value
        for field, choices in {
            "device": ("desktop", "mobile", "tablet", "unknown"),
            "language": ("en", "mr", "hi"),
            "visitor_type": ("user", "anonymous"),
            "view_type": ("page", "quick_use"),
            "answered": ("yes", "no"),
            "target": ("post", "comment"),
            "status": ("pending", "approved", "rejected", "hidden", "open", "reviewed", "dismissed"),
        }.items():
            if field in self.values and self.values[field] not in choices:
                raise ValidationError({field: "Invalid filter value."})
        self.post_id = self.positive_id(params, "post_id", metric in POST_METRICS)
        self.comment_id = self.positive_id(params, "comment_id", metric in ("replies", "likes", "dislikes", "reports"))
        if metric not in TRAFFIC and any(key in params for key in ("visitor_id", "path", "visitor_scope")):
            raise ValidationError({"filters": "Traffic filters require a traffic metric."})
        if "path" in params and metric in ("post_views", "post_visitors"):
            raise ValidationError({"path": "Use a post ID for post traffic."})

    @staticmethod
    def positive_id(params, field, allowed):
        if field not in params:
            return None
        try:
            value = int(params[field])
        except (TypeError, ValueError) as exc:
            raise ValidationError({field: "Invalid record ID."}) from exc
        if not allowed or not 1 <= value <= 9223372036854775807:
            raise ValidationError({field: "Invalid record ID for this metric."})
        return value

    @property
    def narrowed(self):
        return bool(self.search or self.values)

    def nested_source(self, source, query):
        prefix = post_prefix(source)
        if self.post_id is not None:
            key = "pk" if source == "post" else prefix[:-2] + "_id"
            query = query.filter(**{key: self.post_id})
        if self.comment_id is not None:
            if source == "comment":
                query = query.filter(parent_id=self.comment_id)
            elif source.startswith("comment_"):
                query = query.filter(comment_id=self.comment_id)
            else:
                query = query.none()
        return query

    def source_query(self, source, query):
        prefix = post_prefix(source)
        if self.search:
            fields = list(SEARCH_FIELDS[source])
            if prefix is not None:
                fields += [prefix + field for field in POST_SEARCH]
            condition = text_query(fields, self.search)
            if source != "post":
                identity = "reporter_auth_id" if source.endswith("_report") else "user_auth_id"
                condition |= Q(**{identity + "__in": matching_accounts(self.search)}) | Q(**{identity + "__in": matching_subscribers(self.search)})
            query = query.filter(condition)
        for field, value in self.values.items():
            if field == "target":
                if (value == "comment") != source.startswith("comment_"):
                    query = query.none()
            elif field == "category":
                query = query.filter(**{prefix + "category__slug__iexact": value})
            elif field == "answered":
                query = query.filter(answered_at__isnull=value == "no")
            else:
                query = query.filter(**{field + "__iexact": value})
        return query

    def view_query(self, query, post):
        if self.search:
            fields = ["auth_user_id", "visitor__visitor_id", "referrer_url"]
            fields += ["post__" + field for field in POST_SEARCH] if post else ["path", "full_name", "browser_key"]
            query = query.filter(text_query(fields, self.search) |
                                 Q(auth_user_id__in=matching_accounts(self.search)) |
                                 Q(auth_user_id__in=matching_subscribers(self.search)))
        for field, value in self.values.items():
            key = "post__category__slug" if field == "category" else field
            query = query.filter(**{key + "__iexact": value})
        return query

    def visitor_rows(self, rows):
        if self.search:
            # The same verified identity display fields used by the returned table.
            enrich_admin_identities(rows)
            needle = self.search.casefold()
            rows = [row for row in rows if any(
                needle in str(row.get(key) or "").casefold()
                for key in ("visitor_id", "auth_user_id", "full_name", "user_email", "browser")
            ) or any(needle in page["path"].casefold() for page in row["pages"])]
        for key, value in self.values.items():
            rows = [row for row in rows if str(row.get(key, "")).casefold() == value.casefold()]
        sort_key = "total_views" if self.sort.startswith("views") else "last_seen"
        return sorted(rows, key=lambda row: (row[sort_key], row["visitor_id"]),
                      reverse=self.sort in ("newest", "views_desc"))

    def tag_rows(self, rows):
        if self.search:
            rows = [row for row in rows if self.search.casefold() in row["name"].casefold()]
        if self.sort.startswith("name"):
            return sorted(rows, key=lambda row: row["name"].casefold(), reverse=self.sort == "name_desc")
        return sorted(rows, key=lambda row: (row["count"] if self.sort == "count_asc" else -row["count"],
                                             row["name"].casefold()))

    def tag_posts(self, offset, limit):
        """Use the exact same normalization as the tag inventory, without altering it."""
        needle = self.tag.casefold()
        order = ("-created_at", "-pk") if self.sort == "newest" else ("created_at", "pk")
        rows = Post.objects.order_by(*order).values(
            "id", "title_en", "title_mr", "title_hi", "slug", "category__slug", "status", "created_at", "updated_at", "meta_keywords",
        )
        scope_total = total = 0
        results = []
        for row in rows.iterator(chunk_size=1000):
            keywords = row.pop("meta_keywords")
            if not isinstance(keywords, list) or not any(isinstance(tag, str) and tag.strip().casefold() == needle for tag in keywords):
                continue
            scope_total += 1
            if self.search and not any(self.search.casefold() in str(row[field]).casefold() for field in POST_SEARCH):
                continue
            if offset <= total < offset + limit:
                results.append({**row, "source": "post"})
            total += 1
        return total, results, scope_total
