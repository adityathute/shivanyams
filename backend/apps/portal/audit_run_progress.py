"""Bounded, ephemeral progress for a single manual audit on this API instance.

A small atomic JSON file is shared by workers on the same filesystem. This
is not the saved audit report and never contains post data or user details.
Unavailable progress must not prevent an audit from finishing.
"""
import json
import os
import tempfile
from hashlib import sha256
from pathlib import Path
from time import monotonic, time

from django.conf import settings


# Separate installations using different database names/hosts; no credentials.
def progress_path():
    db = settings.DATABASES["default"]
    namespace = sha256(str((db.get("NAME"), db.get("HOST"), db.get("PORT"))).encode()).hexdigest()[:16]
    return Path(tempfile.gettempdir()) / ("shivanyams-audit-" + namespace + ".json")


def read_audit_progress(run_id, path=None):
    try:
        path = path or progress_path()
        with path.open(encoding="utf-8") as handle:
            data = json.loads(handle.read(4096))
        if data.get("run_id") == run_id and 0 <= time() - data["updated_at"] <= 900:
            return data
    except (OSError, ValueError, TypeError, KeyError, AttributeError):
        pass
    return None


class AuditRunProgress:
    def __init__(self, run_id, path=None):
        self.run_id = run_id
        self.path = path
        self.last_write = -1.0
        self.phase = None
        self.processed = 0
        self.total = None

    def update(self, processed, total, phase, phase_processed=None, phase_total=None):
        self.processed, self.total = processed, total
        if phase == self.phase and monotonic() - self.last_write < .25:
            return
        self.phase, self.last_write = phase, monotonic()
        temporary = None
        try:
            path = self.path or progress_path()
            with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, prefix=path.stem + "-", delete=False) as handle:
                temporary = handle.name
                json.dump({"run_id": self.run_id, "processed": processed, "total": total,
                           "phase": phase, "phase_processed": phase_processed, "phase_total": phase_total,
                           "updated_at": time()}, handle)
            os.replace(temporary, path)
            temporary = None
        except OSError:
            pass
        finally:
            if temporary:
                try:
                    os.unlink(temporary)
                except OSError:
                    pass

    def fail(self):
        self.update(self.processed, self.total, "failed")
