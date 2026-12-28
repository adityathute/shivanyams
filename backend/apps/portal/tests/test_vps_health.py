# File Location: shivanyams/backend/apps/portal/tests/test_vps_health.py
# References: Portal VPS snapshot contract; SDK/Auth read-only.
# Cleanup Status: Not Reviewed; standard-library validation regression tests.
import json
import os
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest import TestCase, skipUnless

from apps.portal.vps_health import cpu_percent, read_snapshot, write_snapshot


class VpsHealthTests(TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / "health.json"
        self.now = datetime(2026, 12, 28, 7, tzinfo=timezone.utc)
        self.data = {
            "schema_version": 1, "checked_at": self.now.isoformat(),
            "cpu_percent": 12.5, "ram_percent": 35, "disk_percent": 24,
            "uptime_seconds": 90000, "api_status": "healthy", "api_ms": 5.2,
            "database_status": "healthy",
        }

    def snapshot(self, **changes):
        self.path.write_text(json.dumps(self.data | changes), encoding="utf-8")
        return read_snapshot(self.path, self.now)

    def test_health_thresholds(self):
        self.assertEqual(self.snapshot()["status"], "Healthy")
        self.assertEqual(self.snapshot(ram_percent=80)["status"], "Warning")
        self.assertEqual(self.snapshot(cpu_percent=95)["status"], "Critical")
        self.assertEqual(self.snapshot(database_status="unknown")["status"], "Warning")
        self.assertEqual(self.snapshot(database_status="unhealthy")["status"], "Critical")
        self.assertEqual(self.snapshot(api_status="unreachable", api_ms=None)["status"], "Critical")

    def test_stale_and_future(self):
        self.assertEqual(self.snapshot(checked_at=(self.now - timedelta(seconds=181)).isoformat())["status"], "Stale")
        self.assertIsNone(self.snapshot(checked_at=(self.now + timedelta(seconds=16)).isoformat()))

    def test_missing_and_invalid_snapshot(self):
        self.assertIsNone(read_snapshot("", self.now))
        self.assertIsNone(read_snapshot(self.path, self.now))
        for changes in ({"cpu_percent": -1}, {"ram_percent": True}, {"disk_percent": 101},
                        {"uptime_seconds": 1.5}, {"schema_version": True}, {"api_ms": None},
                        {"checked_at": "2026-12-28"}, {"database_status": "bad"}):
            with self.subTest(changes=changes):
                self.assertIsNone(self.snapshot(**changes))
        self.path.write_text("x" * 4097)
        self.assertIsNone(read_snapshot(self.path, self.now))
        self.path.write_text("{")
        self.assertIsNone(read_snapshot(self.path, self.now))

    def test_no_extra_fields_exposed(self):
        result = self.snapshot(secret="must-not-be-returned")
        self.assertNotIn("secret", result)
        self.assertEqual(result["cpu_percent"], 12.5)

    def test_cpu_sample(self):
        self.assertEqual(cpu_percent((100, 50), (200, 125)), 25.0)
        with self.assertRaises(ValueError):
            cpu_percent((100, 50), (100, 50))

    @skipUnless(os.name == "posix", "Host collector writes on Linux only")
    def test_atomic_host_write(self):
        write_snapshot(self.path, self.data)
        self.assertEqual(read_snapshot(self.path, self.now)["status"], "Healthy")
        self.assertEqual(self.path.stat().st_mode & 0o777, 0o640)
        write_snapshot(self.path, self.data | {"ram_percent": 80})
        self.assertEqual(read_snapshot(self.path, self.now)["status"], "Warning")
