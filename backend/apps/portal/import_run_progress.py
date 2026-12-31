"""Bounded, account-scoped optional import progress on the API filesystem."""
from hashlib import sha256
from uuid import UUID

from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .audit_run_progress import AuditRunProgress, progress_path, read_audit_progress


def progress_key(request, scope, value):
    try:
        if not isinstance(value, str) or len(value) != 36 or UUID(value).version != 4 or str(UUID(value)) != value:
            raise ValueError
    except (ValueError, TypeError, AttributeError) as exc:
        raise ValidationError({"progress": "Invalid import run ID."}) from exc
    # Only an authenticated identity and a matching run can read its counters.
    key = sha256(f"{scope}:{request.user.id}:{value}".encode()).hexdigest()
    base = progress_path()
    # Fixed bounded slots. A collision loses optional progress, never import data.
    path = base.with_name(f"{base.stem}-import-{int(key[:8], 16) % 128:03d}.json")
    return key, path


def start_import_progress(request, scope):
    value = request.headers.get("X-Import-Run")
    if not value:
        return None
    key, path = progress_key(request, scope, value)
    progress = AuditRunProgress(key, path)
    progress.update(0, None, "reading")
    return progress


def import_progress_response(request, scope):
    if set(request.query_params) != {"progress"}:
        raise ValidationError({"progress": "Provide an import run ID."})
    key, path = progress_key(request, scope, request.query_params["progress"])
    data = read_audit_progress(key, path)
    response = Response({"progress": {name: data[name] for name in ("processed", "total", "phase")} if data else None})
    response["Cache-Control"] = "private, no-store"
    return response
