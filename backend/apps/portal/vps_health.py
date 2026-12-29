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
SERVICE_KEYS = ("portal_api", "portal_web", "auth_api", "auth_web", "postgres", "nginx")
SERVICE_STATES = ("healthy", "unhealthy", "starting", "unknown")
CONTAINER_SERVICES = {("shivanyams", "api"): "portal_api", ("shivanyams", "web"): "portal_web",
                      ("shivanya-auth", "api"): "auth_api", ("shivanya-auth", "web"): "auth_web",
                      ("shivanya-db", "postgres"): "postgres"}
STALE_SECONDS = 180


def metric(value, limit):
    return type(value) in (int, float) and math.isfinite(value) and 0 <= value <= limit


def extra_metrics(data):
    """Allowlisted, optional fields; old snapshots remain valid."""
    result = {}
    for key in ("ram_used_bytes", "ram_total_bytes", "disk_used_bytes", "disk_total_bytes",
                "swap_used_bytes", "swap_total_bytes"):
        value = data.get(key)
        if type(value) is int and 0 <= value <= 2**53 - 1:
            result[key] = value
    for name in ("ram", "disk", "swap"):
        used, total = result.get(name + "_used_bytes"), result.get(name + "_total_bytes")
        if used is None or total is None or used > total:
            result.pop(name + "_used_bytes", None)
            result.pop(name + "_total_bytes", None)
    cores = data.get("cpu_cores")
    if type(cores) is int and 1 <= cores <= 65536:
        result["cpu_cores"] = cores
    processor = data.get("cpu_model")
    if isinstance(processor, str) and 0 < len(processor) <= 160 and processor.isprintable():
        result["cpu_model"] = processor
    loads = data.get("load_average")
    if isinstance(loads, list) and len(loads) == 3 and all(metric(v, 1000000) for v in loads):
        result["load_average"] = loads
    for key in ("network_rx_bps", "network_tx_bps"):
        value = data.get(key)
        if metric(value, 2**53 - 1):
            result[key] = value
    interface = data.get("network_interface")
    if isinstance(interface, str) and re.fullmatch(r"[A-Za-z0-9_.:@-]{1,32}", interface):
        result["network_interface"] = interface
    services = data.get("services")
    if isinstance(services, dict):
        result["services"] = {key: services[key] for key in SERVICE_KEYS
                              if services.get(key) in SERVICE_STATES}
    return result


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
        extra = extra_metrics(data)
        services = extra.get("services", {})
        peak = max(data[key] for key in ("cpu_percent", "ram_percent", "disk_percent"))
        status = ("Stale" if age > STALE_SECONDS else
                  "Critical" if api == "unreachable" or database == "unhealthy" or "unhealthy" in services.values() or peak >= 95 else
                  "Warning" if database != "healthy" or any(v != "healthy" for v in services.values()) or peak >= 80 else "Healthy")
        return {key: data[key] for key in ("cpu_percent", "ram_percent", "disk_percent", "uptime_seconds",
                                           "api_status", "database_status", "api_ms")} | {
            "checked_at": stamp.isoformat(), "status": status,
        } | extra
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


def cpu_model():
    try:
        with open("/proc/cpuinfo", encoding="utf-8", errors="replace") as stream:
            for line in stream:
                key, _, value = line.partition(":")
                if key.strip() in ("model name", "Hardware", "Processor") and value.strip():
                    return value.strip()[:160]
    except OSError:
        pass
    return None


def network_counters():
    """Default-route interface only; avoid summing Docker bridges and veth twice."""
    try:
        with open("/proc/net/route", encoding="ascii") as stream:
            routes = [line.split() for line in stream.readlines()[1:]]
        defaults = [row for row in routes if len(row) >= 8 and row[1] == "00000000"
                    and int(row[3], 16) & 1 and row[0] != "lo"]
        if not defaults:
            return None
        name = min(defaults, key=lambda row: int(row[6]))[0]
        with open("/proc/net/dev", encoding="ascii") as stream:
            for line in stream:
                iface, sep, values = line.partition(":")
                if sep and iface.strip() == name:
                    fields = values.split()
                    return name, int(fields[0]), int(fields[8])
    except (OSError, ValueError, IndexError):
        pass
    return None


def network_rates(before, after, seconds):
    if not before or not after or before[0] != after[0] or seconds <= 0:
        return {}
    rx, tx = after[1] - before[1], after[2] - before[2]
    if min(rx, tx) < 0:
        return {}
    return {"network_interface": after[0], "network_rx_bps": round(rx / seconds, 1),
            "network_tx_bps": round(tx / seconds, 1)}


def docker_services():
    """One bounded local Docker listing, fixed service allowlist, no exec or socket in API."""
    states = {key: "unknown" for key in CONTAINER_SERVICES.values()}
    env = {key: value for key, value in os.environ.items()
           if key not in ("DOCKER_HOST", "DOCKER_CONTEXT", "DOCKER_TLS_VERIFY", "DOCKER_CERT_PATH")}
    try:
        result = subprocess.run(
            ["docker", "--host", "unix:///var/run/docker.sock", "ps", "-a",
             "--filter", "label=com.docker.compose.project",
             "--format", '{{.Label "com.docker.compose.project"}}\t{{.Label "com.docker.compose.service"}}\t{{.State}}\t{{.Status}}'],
            capture_output=True, text=True, timeout=3, check=True, env=env)
        found = {}
        for line in result.stdout.splitlines():
            fields = line.split("\t", 3)
            if len(fields) != 4:
                continue
            key = CONTAINER_SERVICES.get(tuple(fields[:2]))
            if not key:
                continue
            state, status = fields[2].lower(), fields[3].lower()
            health = ("unhealthy" if state in ("exited", "dead") or "(unhealthy)" in status else
                      "starting" if state in ("created", "restarting") or "(health: starting)" in status else
                      "healthy" if state == "running" and "(healthy)" in status else "unknown")
            found.setdefault(key, []).append(health)
        for key, values in found.items():
            states[key] = values[0] if len(values) == 1 else "unknown"
    except (OSError, subprocess.SubprocessError):
        pass
    return states


def nginx_service():
    try:
        result = subprocess.run(["systemctl", "show", "nginx.service", "--property=LoadState", "--property=ActiveState"],
                                capture_output=True, text=True, timeout=2, check=True)
        values = dict(line.split("=", 1) for line in result.stdout.splitlines() if "=" in line)
        if values.get("LoadState") != "loaded":
            return "unknown"
        state = values.get("ActiveState")
        return "healthy" if state == "active" else "unhealthy" if state in ("inactive", "failed") else "starting" if state == "activating" else "unknown"
    except (OSError, subprocess.SubprocessError):
        return "unknown"


def collect_host(disk_path, check_database=False, check_services=False):
    if os.name != "posix" or not Path("/proc/stat").is_file() or any(
        Path(marker).exists() for marker in ("/.dockerenv", "/run/.containerenv")
    ):
        raise RuntimeError("Run on the Linux VPS host, not inside Docker.")
    before = cpu_ticks()
    net_before = network_counters()
    started = time.monotonic()
    time.sleep(1)
    cpu = cpu_percent(before, cpu_ticks())
    net_after = network_counters()
    network = network_rates(net_before, net_after, time.monotonic() - started)
    memory = {}
    for line in Path("/proc/meminfo").read_text(encoding="ascii").splitlines():
        key, _, value = line.partition(":")
        if key in ("MemTotal", "MemAvailable", "SwapTotal", "SwapFree"):
            memory[key] = int(value.split()[0])
    ram = round(100 * (memory["MemTotal"] - memory["MemAvailable"]) / memory["MemTotal"], 1)
    fs = os.statvfs(disk_path)
    used = fs.f_blocks - fs.f_bfree
    disk = round(100 * used / (used + fs.f_bavail), 1)
    uptime = int(float(Path("/proc/uptime").read_text(encoding="ascii").split()[0]))
    api, latency = api_probe()
    services = docker_services() if check_services else {}
    if check_services:
        services["nginx"] = nginx_service()
    database = services.get("postgres", "unknown") if check_services else database_probe() if check_database else "unknown"
    extra = {"cpu_cores": os.cpu_count(), "cpu_model": cpu_model(),
             "ram_total_bytes": memory["MemTotal"] * 1024,
             "ram_used_bytes": (memory["MemTotal"] - memory["MemAvailable"]) * 1024,
             "disk_used_bytes": used * fs.f_frsize,
             "disk_total_bytes": (used + fs.f_bavail) * fs.f_frsize,
             **network}
    if "SwapTotal" in memory and "SwapFree" in memory:
        extra.update(swap_total_bytes=memory["SwapTotal"] * 1024,
                     swap_used_bytes=(memory["SwapTotal"] - memory["SwapFree"]) * 1024)
    try:
        extra["load_average"] = list(os.getloadavg())
    except OSError:
        pass
    if check_services:
        extra["services"] = services
    return {"schema_version": 1, "checked_at": datetime.now(timezone.utc).isoformat(),
            "cpu_percent": cpu, "ram_percent": ram, "disk_percent": disk, "uptime_seconds": uptime,
            "api_status": api, "api_ms": latency, "database_status": database, **extra_metrics(extra)}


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
    parser.add_argument("--service-health", action="store_true", help="Optional local Docker and Nginx readiness checks")
    args = parser.parse_args()
    write_snapshot(args.output, collect_host(args.disk_path, args.database_docker, args.service_health))


if __name__ == "__main__":
    main()
