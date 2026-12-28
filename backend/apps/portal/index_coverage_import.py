"""Bounded preview of an English Search Console Page indexing Chart.csv export."""
import csv
import io
import zipfile
from datetime import date, datetime
from zoneinfo import ZoneInfo

MAX_BYTES = 2 * 1024 * 1024
MAX_COUNT = 2**31 - 1


def parse_index_coverage(upload):
    if upload.size > MAX_BYTES:
        raise ValueError("Report exceeds 2 MB.")
    raw = upload.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise ValueError("Report exceeds 2 MB.")
    if upload.name.lower().endswith(".zip"):
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            entries = archive.infolist()
            if len(entries) > 100 or sum(item.file_size for item in entries) > 8 * MAX_BYTES:
                raise ValueError("Archive exceeds report limits.")
            charts = [item for item in entries if not item.is_dir() and item.filename.replace("\\", "/").split("/")[-1].lower() == "chart.csv"]
            if len(charts) != 1 or charts[0].file_size > MAX_BYTES:
                raise ValueError("Expected exactly one Chart.csv in the Google export.")
            with archive.open(charts[0]) as chart:
                raw = chart.read(MAX_BYTES + 1)
    elif not upload.name.lower().endswith(".csv"):
        raise ValueError("Choose a ZIP or CSV report.")
    if len(raw) > MAX_BYTES:
        raise ValueError("Chart exceeds 2 MB.")
    reader = csv.DictReader(io.StringIO(raw.decode("utf-8-sig"), newline=""), strict=True)
    headers = [str(name).strip().lower() for name in (reader.fieldnames or [])]
    if len(headers) != len(set(headers)) or not {"date", "indexed", "not indexed"}.issubset(headers):
        raise ValueError("Expected English Date, Indexed and Not indexed columns in Chart.csv.")
    reader.fieldnames = headers
    latest = None
    today = datetime.now(ZoneInfo("America/Los_Angeles")).date()
    seen = set()
    for index, row in enumerate(reader):
        if index >= 5000:
            raise ValueError("Too many chart rows.")
        if None in row:
            raise ValueError("Invalid chart row.")
        day = date.fromisoformat(row["date"].strip())
        if day > today or day in seen:
            raise ValueError("Future or duplicate report date.")
        seen.add(day)
        counts = []
        for key in ("indexed", "not indexed"):
            value = row[key].strip()
            if not value.isascii() or not value.isdigit() or len(value) > 10 or int(value) > MAX_COUNT:
                raise ValueError("Counts must be nonnegative whole numbers.")
            counts.append(int(value))
        if latest is None or day.isoformat() > latest["report_date"]:
            latest = {"report_date": day.isoformat(), "indexed": counts[0], "not_indexed": counts[1]}
    if latest is None:
        raise ValueError("No dated indexing counts found.")
    return latest
