"""Transactional milestone persistence and privacy-safe aggregate projections."""
from datetime import date

from django.db import transaction
from django.db.models import Exists, OuterRef
from django.utils import timezone

from .achievement_definitions import CONTRIBUTIONS, RULE_VERSION, WEBSITE, levels
from .models import AchievementRead, AchievementRecord, AchievementState


def definitions(scope):
    return WEBSITE if scope == "website" else CONTRIBUTIONS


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
    if scope == "website" and "registered_accounts" not in merged and "registered_accounts" in previous:
        merged["registered_accounts"] = previous["registered_accounts"]
    for rule in definitions(scope):
        key = rule["key"]
        item = merged.get(key)
        if not item or type(item.get("value")) is not int or item["value"] < 0:
            continue
        value = item["value"]
        item.setdefault("measured_at", now.isoformat())
        start = date.fromisoformat(item["start"]) if item.get("start") else None
        for threshold in levels(value, rule["first"]):
            if threshold > value:
                break
            crossing = next((day for day, total in item.get("crossings", []) if total >= threshold), None)
            AchievementRecord.objects.get_or_create(
                scope=scope, owner=owner, metric=key, threshold=threshold, rule_version=RULE_VERSION,
                defaults={"measured_value": value, "observed_at": now,
                          "achieved_date": date.fromisoformat(crossing) if crossing else None,
                          "tracking_start": start, "evidence": item["evidence"],
                          "historical": first_snapshot or key not in previous},
            )
        # Daily crossing arrays need not be persisted in the snapshot.
        item.pop("crossings", None)
    state.measurements = merged
    state.checked_at = now
    state.save(update_fields=["measurements", "checked_at"])


def projection(scope, owner, account=None, page=1):
    state = AchievementState.objects.filter(scope=scope, owner=owner).first()
    measurements = state.measurements if state else {}
    records = AchievementRecord.objects.filter(scope=scope, owner=owner, rule_version=RULE_VERSION)
    maxima = {}
    for metric, threshold in records.order_by().values_list("metric", "threshold"):
        maxima[metric] = max(maxima.get(metric, 0), threshold)
    rows = []
    for rule in definitions(scope):
        item = measurements.get(rule["key"])
        value = item.get("value") if item else None
        high = max(value or 0, maxima.get(rule["key"], 0))
        target = next((level for level in levels(high, rule["first"]) if level > high), None)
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
    history = []
    for record in records.order_by("-observed_at", "-threshold", "-pk")[(page - 1) * 100:page * 100]:
        elapsed = (record.achieved_date - record.tracking_start).days if record.achieved_date and record.tracking_start else None
        history.append({"id": record.pk, "metric": record.metric, "threshold": record.threshold,
                        "measured_value": record.measured_value, "observed_at": record.observed_at,
                        "achieved_date": record.achieved_date, "tracking_start": record.tracking_start,
                        "elapsed_days": elapsed, "evidence": record.evidence, "historical": record.historical})
    return {"scope": scope, "checked_at": state.checked_at if state else None,
            "metrics": rows, "unlocked": records.count(), "history": history,
            "page": page, "page_size": 100, "unread_count": unread_count,
            "unread_ids": sorted(unread_ids),
            "latest_unread": next(iter(unread.order_by("-observed_at", "-pk").values("id", "metric", "threshold", "observed_at")[:1]), None)}
