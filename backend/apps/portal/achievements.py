"""Aggregate achievements for verified admins and active staff."""
import csv
import json
from datetime import date, timedelta

from django.core.serializers.json import DjangoJSONEncoder
from django.db import transaction
from django.db.models import Exists, OuterRef, Q
from django.http import StreamingHttpResponse
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from .staff_management import management_page_size

from .achievement_calculations import measurement, website_measurements
from .achievement_external import optional_search_measurements
from .achievement_services import (
    base_definitions,
    definitions,
    history_query,
    projection,
    reconcile,
    serialize_record,
    valid_records,
)
from .models import (
    AchievementCorrection,
    AchievementRead,
    AchievementRecord,
    AchievementRuleAudit,
    AchievementRuleSetting,
    PortalStaff,
)
from .permissions import IsPortalAdmin
from .staff_access import valid_identity
from .staff_dashboard import PrivateStaffView, current_staff
from .statistics_auth import auth_statistics


def achievement_scopes(request, view):
    if IsPortalAdmin().has_permission(request, view):
        return True, ("website", "team", "personal")
    staff = current_staff(request)
    if staff is None:
        raise PermissionDenied("Active staff or administrator access required.")
    return False, ("website", "team", "personal") if "statistics.website" in staff[1] else ("personal",)


def achievement_visibility(account, scopes):
    visible = Q(scope="personal", owner=account)
    shared = [scope for scope in scopes if scope != "personal"]
    if shared:
        visible |= Q(scope__in=shared, owner="")
    return visible


def authorized_scope(request, view):
    admin, scopes = achievement_scopes(request, view)
    scope = request.query_params.get("scope", scopes[0])
    owner = request.query_params.get("owner")
    if scope not in ("website", "team", "personal"):
        raise ValidationError("Invalid scope.")
    if scope not in scopes:
        raise PermissionDenied("Website statistics permission is required for shared achievements.")
    if owner is not None and (not admin or scope != "personal" or not valid_identity(owner)):
        raise PermissionDenied("Only administrators can select a contributor.")
    return admin, scope, (owner or str(request.user.id)) if scope == "personal" else ""


def history_filters(request, scope):
    category = request.query_params.get("category", "all")
    term = request.query_params.get("q", "").strip()
    month = request.query_params.get("month", "")
    if category not in {"all", *(rule["category"] for rule in definitions(scope))} or len(term) > 120:
        raise ValidationError("Invalid history filter.")
    if month:
        try:
            if len(month) != 7 or date.fromisoformat(month + "-01").isoformat()[:7] != month or month >= "9999-12":
                raise ValueError
        except ValueError as exc:
            raise ValidationError("Invalid month.") from exc
    return category, term, month


class Achievements(PrivateStaffView):
    def get(self, request):
        if set(request.query_params) - {"scope", "owner", "page", "page_size", "category", "q", "month"}:
            raise ValidationError("Unsupported filters.")
        admin, scope, owner = authorized_scope(request, self)
        category, term, month = history_filters(request, scope)
        raw_page = request.query_params.get("page", "1")
        if not raw_page.isascii() or not raw_page.isdecimal() or len(raw_page) > 6 or not 1 <= int(raw_page) <= 100000:
            raise ValidationError("Invalid page.")
        result = projection(scope, owner, str(request.user.id), int(raw_page), category, term, month, page_size=management_page_size(request, default=100))
        if admin and scope == "personal":
            result["contributors"] = list(PortalStaff.objects.order_by("display_name", "pk").values("auth_user_id", "display_name")[:500])
        return Response(result)

    def post(self, request):
        if not IsPortalAdmin().has_permission(request, self):
            raise PermissionDenied("Administrator access required.")
        if request.data != {} or request.query_params:
            raise ValidationError("No parameters accepted.")
        now = timezone.now()
        # Auth is only queried with the authenticated administrator's verified token.
        from django.core.cache import cache
        lock = "portal:achievements:website-refresh"
        if not cache.add(lock, True, timeout=300):
            return Response({"detail": "Refresh already running."}, status=409)
        try:
            data = website_measurements(now)
            auth = auth_statistics(request.auth, start=now - timedelta(days=30), end=now)
            count = auth.get("total_registered_users")
            if type(count) is int and count >= 0:
                data["registered_accounts"] = measurement(count, "Observed authoritative Auth account total; deleted accounts and historical crossing dates unavailable.")
            recent = auth.get("new_registrations")
            if type(recent) is int and recent >= 0:
                data["registered_new_30d"] = measurement(recent, "Existing Auth accounts created within last 30 days; deleted accounts excluded.")
            data.update(optional_search_measurements())
            reconcile("website", "", data, now)
        finally:
            cache.delete(lock)
        return Response(projection("website", ""))


class AchievementAcknowledgement(PrivateStaffView):
    def post(self, request):
        _, scopes = achievement_scopes(request, self)
        ids = request.data.get("ids") if isinstance(request.data, dict) else None
        if request.query_params or not isinstance(ids, list) or not 1 <= len(ids) <= 50 or any(type(value) is not int or not 0 < value <= 9223372036854775807 for value in ids):
            raise ValidationError("Provide up to 50 valid milestone IDs.")
        account = str(request.user.id)
        records = valid_records(AchievementRecord.objects.filter(pk__in=ids, historical=False)).filter(achievement_visibility(account, scopes))
        allowed = list(records.values_list("pk", flat=True))
        if set(allowed) != set(ids):
            raise PermissionDenied("One or more achievements cannot be acknowledged.")
        AchievementRead.objects.bulk_create([AchievementRead(account=account, record_id=pk) for pk in allowed], ignore_conflicts=True)
        return Response({"acknowledged": len(allowed)})


class CsvEcho:
    def write(self, value):
        return value


def csv_safe(value):
    text = "" if value is None else str(value)
    return "'" + text if text.lstrip().startswith(("=", "+", "-", "@")) or text.startswith(("\t", "\r", "\n")) else text


class AchievementExport(PrivateStaffView):
    def get(self, request):
        if set(request.query_params) - {"scope", "owner", "category", "q", "month", "export_format"}:
            raise ValidationError("Unsupported export filters.")
        _, scope, owner = authorized_scope(request, self)
        category, term, month = history_filters(request, scope)
        kind = request.query_params.get("export_format", "csv")
        if kind not in ("csv", "json"):
            raise ValidationError("Invalid export format.")
        records = history_query(scope, owner, category, term, month).order_by("-display_date", "-threshold", "-pk")
        labels = {rule["key"]: rule["title"] for rule in definitions(scope)}

        def rows():
            for record in records.iterator(chunk_size=500):
                yield {**serialize_record(record), "title": labels.get(record.metric, record.metric)}

        def stream():
            if kind == "json":
                yield "["
                first = True
                for row in rows():
                    yield ("" if first else ",") + json.dumps(row, cls=DjangoJSONEncoder, ensure_ascii=False)
                    first = False
                yield "]"
            else:
                columns = ("id", "metric", "title", "threshold", "measured_value", "observed_at", "achieved_date", "tracking_start", "elapsed_days", "evidence", "historical")
                writer = csv.writer(CsvEcho())
                yield "\ufeff" + writer.writerow(columns)
                for row in rows():
                    yield writer.writerow([csv_safe(row.get(key)) for key in columns])

        response = StreamingHttpResponse(stream(), content_type="application/json" if kind == "json" else "text/csv; charset=utf-8")
        response["Content-Disposition"] = f'attachment; filename="shivanyams-{scope}-achievements.{kind}"'
        return response


class AchievementInbox(PrivateStaffView):
    def get(self, request):
        if request.query_params:
            raise ValidationError("No parameters accepted.")
        _, scopes = achievement_scopes(request, self)
        account = str(request.user.id)
        records = valid_records(AchievementRecord.objects.filter(historical=False)).filter(achievement_visibility(account, scopes)).annotate(seen=Exists(AchievementRead.objects.filter(account=account, record_id=OuterRef("pk")))).filter(seen=False)
        items = []
        for record in records.order_by("-observed_at", "-pk")[:20]:
            labels = {rule["key"]: rule["title"] for rule in definitions(record.scope)}
            items.append({"id": record.pk, "scope": record.scope, "title": labels.get(record.metric, record.metric),
                          "threshold": record.threshold, "observed_at": record.observed_at})
        return Response({"count": records.count(), "items": items, "scopes": scopes})


class AchievementCorrections(PrivateStaffView):
    def get(self, request):
        if not IsPortalAdmin().has_permission(request, self):
            raise PermissionDenied("Administrator access required.")
        if set(request.query_params) != {"record"}:
            raise ValidationError("Specify a record ID.")
        raw = request.query_params["record"]
        if not raw.isascii() or not raw.isdecimal() or len(raw) > 19 or not 0 < int(raw) <= 9223372036854775807:
            raise ValidationError("Invalid record ID.")
        record = AchievementRecord.objects.filter(pk=int(raw)).first()
        if record is None:
            return Response({"detail": "Record not found."}, status=404)
        history = list(record.corrections.order_by("-pk").values("action", "reason", "actor", "created_at")[:100])
        return Response({"record": serialize_record(record), "scope": record.scope,
                         "valid": not history or history[0]["action"] == "restore", "corrections": history})

    @transaction.atomic
    def post(self, request):
        if not IsPortalAdmin().has_permission(request, self):
            raise PermissionDenied("Administrator access required.")
        data = request.data
        if request.query_params or not isinstance(data, dict) or set(data) != {"record", "action", "reason"}:
            raise ValidationError("Specify record, action and reason.")
        pk, action, reason = data["record"], data["action"], data["reason"]
        if type(pk) is not int or not 0 < pk <= 9223372036854775807 or action not in ("invalidate", "restore") or not isinstance(reason, str) or not 5 <= len(reason.strip()) <= 500:
            raise ValidationError("Invalid correction.")
        record = AchievementRecord.objects.select_for_update().filter(pk=pk).first()
        if record is None:
            return Response({"detail": "Record not found."}, status=404)
        latest = record.corrections.order_by("-pk").first()
        valid = latest is None or latest.action == "restore"
        if (action == "restore") == valid:
            raise ValidationError("Record already has that state.")
        AchievementCorrection.objects.create(record=record, actor=str(request.user.id), action=action, reason=reason.strip())
        return Response({"record": pk, "valid": action == "restore"})


class AchievementSettings(PrivateStaffView):
    def get(self, request):
        if not IsPortalAdmin().has_permission(request, self):
            raise PermissionDenied("Administrator access required.")
        if request.query_params:
            raise ValidationError("No parameters accepted.")
        return Response({
            "rules": [{"scope": scope, **rule} for scope in ("website", "team", "personal") for rule in definitions(scope)],
            "audit": list(AchievementRuleAudit.objects.order_by("-pk").values("scope", "metric", "actor", "before", "after", "reason", "created_at")[:100]),
        })

    @transaction.atomic
    def post(self, request):
        if not IsPortalAdmin().has_permission(request, self):
            raise PermissionDenied("Administrator access required.")
        data = request.data
        if request.query_params or not isinstance(data, dict) or set(data) != {"scope", "metric", "enabled", "first", "reason"}:
            raise ValidationError("Invalid settings request.")
        scope, metric, enabled, first, reason = (data[key] for key in ("scope", "metric", "enabled", "first", "reason"))
        if scope not in ("website", "team", "personal") or not isinstance(metric, str) or type(enabled) is not bool or type(first) is not int or not 1 <= first <= 10**12 or not isinstance(reason, str) or not 5 <= len(reason.strip()) <= 500:
            raise ValidationError("Invalid rule setting.")
        rule = next((item for item in base_definitions(scope) if item["key"] == metric), None)
        if rule is None:
            raise ValidationError("Unknown metric.")
        row, _ = AchievementRuleSetting.objects.get_or_create(scope=scope, metric=metric, defaults={"first": rule["first"]})
        row = AchievementRuleSetting.objects.select_for_update().get(pk=row.pk)
        before = {"enabled": row.enabled, "first": row.first}
        after = {"enabled": enabled, "first": first}
        if before != after:
            row.enabled, row.first = enabled, first
            row.save(update_fields=["enabled", "first", "updated_at"])
            AchievementRuleAudit.objects.create(scope=scope, metric=metric, actor=str(request.user.id),
                                                before=before, after=after, reason=reason.strip())
        return Response({"scope": scope, "metric": metric, **after})
