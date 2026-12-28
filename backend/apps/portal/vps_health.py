# File Location: shivanyams/backend/apps/portal/vps_health.py
# References: existing Portal API and shivanya-db Compose healthcheck; SDK/Auth read-only.
# Cleanup Status: Not Reviewed; standard-library host collector and bounded snapshot reader.
"""Run the collector on the Linux VPS host, never inside the web container."""
import argparse
import json
import math
import os
import re
import stat
import subprocess
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener

MAX_BYTES = 4096
STALE_SECONDS = 180


def metric(value, limit):
    return type(value) in (int, float) and math.isfinite(value) and 0 <= value <= limit


def read_snapshot(filename, now):
    """Read only an operator-configured regular file, never a URL or request parameter."""
    if not filename:
        return None
    try:
        with os.fdopen(os.open(filename, os.O_RDONLY | getattr(os, "O_NONBLOCK", 0) | getattr(os, "O_BINARY", 0)), "rb") as stream:
            info = os.fstat(stream.fileno())
            if not stat.S_ISREG(info.st_mode) or info.st_size > MAX_BYTES:
                return None
            raw = stream.read(MAX_BYTES + 1)
        if len(raw) > MAX_BYTES:
            return None
        data = json.loads(raw)
        if not isinstance(data, dict) or type(data.get("schema_version")) is not int or data["schema_version"] != 1:
            return None
        stamp = datetime.fromisoformat(data["checked_at"])
        if stamp.tzinfo is None:
            return None
        age = (now - stamp).total_seconds()
        if age < -15:
            return None
        for name in ("cpu_percent", "ram_percent", "disk_percent"):
            if not metric(data.get(name), 100):
                return None
        if type(data.get("uptime_seconds")) is not int or not 0 <= data["uptime_seconds"] <= 2**53 - 1:
            return None
        api, database = data.get("api_status"), data.get("database_status")
        if api not in ("healthy", "unreachable") or database not in ("healthy", "unhealthy", "starting", "unknown"):
            return None
        latency = data.get("api_ms")
        if (api == "healthy" and not metric(latency, 60000)) or (api != "healthy" and latency is not None):
            return None
        peak = max(data[key] for key in ("cpu_percent", "ram_percent", "disk_percent"))
        status = ("Stale" if age > STALE_SECONDS else
                  "Critical" if api == "unreachable" or database == "unhealthy" or peak >= 95 else
                  "Warning" if database != "healthy" or peak >= 80 else "Healthy")
        return {key: data[key] for key in ("cpu_percent", "ram_percent", "disk_percent", "uptime_seconds",
                                           "api_status", "database_status", "api_ms")} | {
            "checked_at": stamp.isoformat(), "status": status,
        }
    except (OSError, ValueError, TypeError, KeyError, OverflowError):
        return None


def cpu_ticks():
    with open("/proc/stat", encoding="ascii") as stream:
        fields = stream.readline().split()
    ticks = [int(value) for value in fields[1:9]]
    if fields[0] != "cpu" or len(ticks) != 8:
        raise ValueError("Host CPU counters unavailable")
    return sum(ticks), ticks[3] + ticks[4]


def cpu_percent(before, after):
    elapsed, idle = after[0] - before[0], after[1] - before[1]
    if elapsed <= 0 or not 0 <= idle <= elapsed:
        raise ValueError("Invalid host CPU sample")
    return round(100 * (elapsed - idle) / elapsed, 1)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def api_probe():
    # Fixed loopback endpoint, no redirects, proxy, credentials or arbitrary destinations.
    request = Request("http://127.0.0.1:8001/health/", headers={"X-Forwarded-Proto": "https"})
    start = time.monotonic()
    try:
        with build_opener(ProxyHandler({}), NoRedirect()).open(request, timeout=2) as response:
            data = json.loads(response.read(MAX_BYTES + 1))
            if (response.status == 200 and isinstance(data, dict) and data.get("status") == "ok"
                    and data.get("service") == "shivanyams-job-portal-api"):
                return "healthy", round((time.monotonic() - start) * 1000, 1)
    except (OSError, ValueError, TypeError):
        pass
    return "unreachable", None


def database_probe():
    """Reuse the existing local Docker PostgreSQL readiness check; never exec into it."""
    env = {key: value for key, value in os.environ.items()
           if key not in ("DOCKER_HOST", "DOCKER_CONTEXT", "DOCKER_TLS_VERIFY", "DOCKER_CERT_PATH")}
    docker = ["docker", "--host", "unix:///var/run/docker.sock"]
    try:
        result = subprocess.run(docker + ["ps", "--filter", "label=com.docker.compose.project=shivanya-db",
                                          "--filter", "label=com.docker.compose.service=postgres",
                                          "--format", "{{.ID}}"], capture_output=True, text=True, timeout=3, check=True, env=env)
        ids = result.stdout.split()
        if not ids:
            return "unhealthy"
        if len(ids) != 1 or not re.fullmatch(r"[0-9a-f]{12,64}", ids[0]):
            return "unknown"
        result = subprocess.run(docker + ["inspect", "--format", "{{.State.Health.Status}}", ids[0]],
                                capture_output=True, text=True, timeout=3, check=True, env=env)
        status = result.stdout.strip()
        return status if status in ("healthy", "unhealthy", "starting") else "unknown"
    except (OSError, subprocess.SubprocessError):
        return "unknown"


def collect_host(disk_path, check_database=False):
    if os.name != "posix" or not Path("/proc/stat").is_file() or any(
        Path(marker).exists() for marker in ("/.dockerenv", "/run/.containerenv")
    ):
        raise RuntimeError("Run on the Linux VPS host, not inside Docker.")
    before = cpu_ticks()
    time.sleep(1)
    cpu = cpu_percent(before, cpu_ticks())
    memory = {}
    for line in Path("/proc/meminfo").read_text(encoding="ascii").splitlines():
        key, _, value = line.partition(":")
        if key in ("MemTotal", "MemAvailable"):
            memory[key] = int(value.split()[0])
    ram = round(100 * (memory["MemTotal"] - memory["MemAvailable"]) / memory["MemTotal"], 1)
    fs = os.statvfs(disk_path)
    used = fs.f_blocks - fs.f_bfree
    disk = round(100 * used / (used + fs.f_bavail), 1)
    uptime = int(float(Path("/proc/uptime").read_text(encoding="ascii").split()[0]))
    api, latency = api_probe()
    database = database_probe() if check_database else "unknown"
    return {"schema_version": 1, "checked_at": datetime.now(timezone.utc).isoformat(),
            "cpu_percent": cpu, "ram_percent": ram, "disk_percent": disk, "uptime_seconds": uptime,
            "api_status": api, "api_ms": latency, "database_status": database}


def write_snapshot(filename, data):
    """Atomic replacement in an existing operator-managed, setgid directory."""
    path = Path(filename)
    fd, temporary = tempfile.mkstemp(prefix=".vps-health-", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as stream:
            os.fchmod(stream.fileno(), 0o640)
            json.dump(data, stream, allow_nan=False, separators=(",", ":"))
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--disk-path", default="/")
    parser.add_argument("--database-docker", action="store_true")
    args = parser.parse_args()
    write_snapshot(args.output, collect_host(args.disk_path, args.database_docker))


if __name__ == "__main__":
    main()
