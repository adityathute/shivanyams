"""Manual admin-only audit; never publish, fetch source URLs or run automatically."""
import json
from collections import Counter
from threading import Lock

from django.db import connection, transaction
from django.utils import timezone
from rest_framework.response import Response

from .management.commands.audit_published_content import AuditCapacityError, build_published_audit
from .permissions import IsPortalAdmin
from .staff_dashboard import PrivateStaffView

MAX_POSTS = 1500
MAX_REPORT_BYTES = 12 * 1024 * 1024
# Reserve an application-specific PostgreSQL advisory lock, released at transaction end.
AUDIT_LOCK_KEY = 8312041201
local_lock = Lock()


class AdminContentAudit(PrivateStaffView):
    permission_classes = (IsPortalAdmin,)

    def post(self, request):
        if request.query_params or request.data != {"manual": True} or request.data.get("manual") is not True:
            return Response({"detail": "Explicit manual audit required."}, status=400)
        if not local_lock.acquire(blocking=False):
            return Response({"detail": "An audit is already running."}, status=409)
        try:
            with transaction.atomic():
                if connection.vendor == "postgresql":
                    with connection.cursor() as cursor:
                        cursor.execute("SELECT pg_try_advisory_xact_lock(%s)", [AUDIT_LOCK_KEY])
                        if not cursor.fetchone()[0]:
                            return Response({"detail": "An audit is already running."}, status=409)
                rows, tags = build_published_audit(max_posts=MAX_POSTS)
                payload = {
                    "checked_at": timezone.now().isoformat(),
                    "compared_published_posts": len(rows),
                    "priorities": dict(Counter(row["priority"] for row in rows)),
                    "rows": rows,
                    "tags": tags,
                }
                if len(json.dumps(payload, ensure_ascii=False).encode("utf-8")) > MAX_REPORT_BYTES:
                    raise AuditCapacityError("Report exceeds interactive size limit; use the management command.")
            return Response(payload)
        except AuditCapacityError as exc:
            return Response({"detail": str(exc)}, status=422)
        finally:
            local_lock.release()
