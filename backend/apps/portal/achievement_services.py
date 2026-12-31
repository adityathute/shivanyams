"""Transactional milestone persistence and privacy-safe aggregate projections."""
from datetime import date, datetime, timedelta
from math import ceil
from zoneinfo import ZoneInfo

from django.db import transaction
from django.db.models import Count, Exists, Max, OuterRef, Q, Subquery
from django.db.models.functions import Coalesce, TruncDate
from django.utils import timezone

from .achievement_definitions import CONTRIBUTIONS, RULE_VERSION, WEBSITE, levels
from .models import (
    AchievementCorrection,
    AchievementRead,
    AchievementRecord,
    AchievementRuleSetting,
    AchievementState,
)


def base_definitions(scope):
    return WEBSITE if scope == "website" else CONTRIBUTIONS


def definitions(scope):
    overrides = {row.metric: row for row in AchievementRuleSetting.objects.filter(scope=scope)}
    return [{**rule, "enabled": overrides[rule["key"]].enabled if rule["key"] in overrides else True,
             "first": overrides[rule["key"]].first if rule["key"] in overrides else rule["first"]}
            for rule in base_definitions(scope)]


@transaction.atomic
def reconcile(scope, owner, measurements, now=None):
    now = now or timezone.now()
    state, _ = AchievementState.objects.get_or_create(scope=scope, owner=owner, defaults={"checked_at": now})
    state = AchievementState.objects.select_for_update().get(pk=state.pk)
    if state.checked_at > now:
        return
    previous = state.measurements
    first_snapshot = not bool(previous)
    merged = dict(measurements)
    # Auth accounts are measured independently with authorized admin credentials.
    if scope == "website":
        for key in ("registered_accounts", "registered_new_30d", "registered_verified", "registered_active", "gsc_clicks_30d", "gsc_impressions_30d", "gsc_clicks_day", "gsc_impressions_day"):
            if key not in merged and key in previous:
                merged[key] = previous[key]
    existing = set(AchievementRecord.objects.filter(scope=scope, owner=owner, rule_version=RULE_VERSION).values_list("metric", "threshold"))
    pending = []
    for rule in definitions(scope):
        key = rule["key"]
        item = merged.get(key)
        if not item or type(item.get("value")) is not int or item["value"] < 0:
            continue
        value = item["value"]
        item.setdefault("measured_at", now.isoformat())
        if not rule["enabled"]:
            item.pop("crossings", None)
            continue
        start = date.fromisoformat(item["start"]) if item.get("start") else None
        for threshold in levels(value, rule["first"]):
            if threshold > value:
                break
            if (key, threshold) in existing:
                continue
            crossing = next((day for day, total in item.get("crossings", []) if total >= threshold), None)
            pending.append(AchievementRecord(
                scope=scope, owner=owner, metric=key, threshold=threshold, rule_version=RULE_VERSION,
                measured_value=value, observed_at=now,
                achieved_date=date.fromisoformat(crossing) if crossing else None,
                tracking_start=start, evidence=item["evidence"],
                historical=first_snapshot or key not in previous,
            ))
        # Daily crossing arrays need not be persisted in the snapshot.
        item.pop("crossings", None)
    AchievementRecord.objects.bulk_create(pending, ignore_conflicts=True, batch_size=500)
    state.measurements = merged
    state.checked_at = now
    state.save(update_fields=["measurements", "checked_at"])


def valid_records(records):
    latest = AchievementCorrection.objects.filter(record_id=OuterRef("pk")).order_by("-pk").values("action")[:1]
    return records.annotate(correction_action=Subquery(latest)).filter(Q(correction_action__isnull=True) | Q(correction_action="restore"))


def history_query(scope, owner, category="all", term="", month=""):
    rules = definitions(scope)
    keys = [rule["key"] for rule in rules if
            (category == "all" or category == rule["category"]) and
            (not term or term.casefold() in rule["title"].casefold() or term.casefold() in rule["key"].casefold())]
    records = AchievementRecord.objects.filter(scope=scope, owner=owner, rule_version=RULE_VERSION, metric__in=keys)
    records = valid_records(records).annotate(display_date=Coalesce("achieved_date", TruncDate("observed_at", tzinfo=ZoneInfo("Asia/Kolkata"))))
    if month:
        start = date.fromisoformat(month + "-01")
        end = (start + timedelta(days=32)).replace(day=1)
        records = records.filter(display_date__gte=start, display_date__lt=end)
    return records


def serialize_record(record):
    elapsed = (record.achieved_date - record.tracking_start).days if record.achieved_date and record.tracking_start else None
    return {"id": record.pk, "metric": record.metric, "threshold": record.threshold,
            "measured_value": record.measured_value, "observed_at": record.observed_at,
            "achieved_date": record.achieved_date, "tracking_start": record.tracking_start,
            "elapsed_days": elapsed, "evidence": record.evidence, "historical": record.historical}


def growth_details(records, rows, measurements):
    # Forecast only retained cumulative website-view crossings, not fluctuating snapshots.
    result = []
    for row in rows:
        if row["key"] != "website_views":
            continue
        points = list(records.filter(metric=row["key"], achieved_date__isnull=False)
                      .order_by("-threshold").values("threshold", "achieved_date")[:2])
        if len(points) != 2:
            continue
        latest, previous = points
        days = (latest["achieved_date"] - previous["achieved_date"]).days
        delta = latest["threshold"] - previous["threshold"]
        forecast = None
        rate = delta / days if days > 0 and delta > 0 else None
        item = measurements.get(row["key"], {})
        stamp = item.get("measured_at")
        if rate and stamp and row["next"] is not None and row["value"] is not None and row["value"] >= latest["threshold"]:
            base = datetime.fromisoformat(stamp).astimezone(ZoneInfo("Asia/Kolkata")).date()
            remaining = max(0, row["next"] - row["value"])
            estimate = ceil(remaining / rate)
            if 0 < estimate <= 3650:
                forecast = (base + timedelta(days=estimate)).isoformat()
        result.append({"metric": row["key"], "previous": previous, "latest": latest,
                       "days_between": days, "rate_per_day": round(rate, 2) if rate else None,
                       "estimated_next_date": forecast, "forecast_basis": "Linear estimate from two retained threshold crossing dates; not a promise."})
    return result


def projection(scope, owner, account=None, page=1, category="all", term="", month="", page_size=100):
    state = AchievementState.objects.filter(scope=scope, owner=owner).first()
    measurements = state.measurements if state else {}
    records = valid_records(AchievementRecord.objects.filter(scope=scope, owner=owner, rule_version=RULE_VERSION))
    maxima = dict(records.order_by().values("metric").annotate(highest=Max("threshold")).values_list("metric", "highest"))
    rows = []
    for rule in definitions(scope):
        item = measurements.get(rule["key"])
        value = item.get("value") if item else None
        high = max(value or 0, maxima.get(rule["key"], 0))
        target = next((level for level in levels(high, rule["first"]) if level > high), None) if rule["enabled"] else None
        rows.append({**rule, "value": value, "next": target, "highest_unlocked": maxima.get(rule["key"]),
                     "evidence": item.get("evidence") if item else "Not measured",
                     "measured_at": item.get("measured_at") if item else None})
    unread = records.none()
    if account and (scope != "personal" or owner == account):
        unread = records.filter(historical=False).annotate(
            seen=Exists(AchievementRead.objects.filter(account=account, record_id=OuterRef("pk")))
        ).filter(seen=False)
    unread_count = unread.count()
    unread_ids = set(unread.order_by("-observed_at", "-pk").values_list("pk", flat=True)[:50])
    filtered = history_query(scope, owner, category, term, month)
    history = [serialize_record(record) for record in filtered.order_by("-display_date", "-threshold", "-pk")[(page - 1) * page_size:page * page_size]]
    calendar = list(filtered.order_by().values("display_date").annotate(total=Count("pk")).order_by("-display_date")[:366])
    latest = records.order_by("-observed_at", "-threshold", "-pk").first()
    latest_unread = unread.order_by("-observed_at", "-pk").first()
    return {"scope": scope, "checked_at": state.checked_at if state else None,
            "metrics": rows, "unlocked": records.count(), "history": history,
            "page": page, "page_size": page_size, "history_total": filtered.count(), "calendar": calendar,
            "latest": serialize_record(latest) if latest else None, "growth": growth_details(records, rows, measurements), "unread_count": unread_count,
            "unread_ids": sorted(unread_ids),
            "latest_unread": serialize_record(latest_unread) if latest_unread else None}
