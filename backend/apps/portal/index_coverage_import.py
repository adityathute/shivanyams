"""Bounded English Google Search Console page indexing report parser."""
import csv
import io
import re
import zipfile
from datetime import date, datetime
from zoneinfo import ZoneInfo

MAX_BYTES = 20 * 1024 * 1024
MAX_EXPANDED = 80 * 1024 * 1024
MAX_COUNT = 2**31 - 1

def parse_index_coverage(upload):
    if upload.size > MAX_BYTES:
        raise ValueError("Report exceeds 20 MB.")
    raw = upload.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise ValueError("Report exceeds 20 MB.")
    name = upload.name.lower()
    if name.endswith((".zip", ".xlsx")):
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            entries = archive.infolist()
            if len(entries) > 1000 or sum(item.file_size for item in entries) > MAX_EXPANDED or any(item.flag_bits & 1 for item in entries):
                raise ValueError("Archive exceeds safe limits or is encrypted.")
            if name.endswith(".zip"):
                charts = [item for item in entries if not item.is_dir() and item.filename.replace("\\", "/").split("/")[-1].lower() == "chart.csv"]
                if len(charts) != 1:
                    raise ValueError("ZIP must contain exactly one Chart.csv from Google Page indexing.")
                with archive.open(charts[0]) as chart:
                    raw = chart.read(MAX_BYTES + 1)
    if name.endswith(".xlsx"):
        from openpyxl import load_workbook
        book = load_workbook(io.BytesIO(raw), read_only=True, data_only=True, keep_links=False)
        try:
            matches = [sheet for sheet in book.worksheets if sheet.title.strip().lower() == "chart"]
            if len(matches) != 1:
                raise ValueError("Excel export must contain a Chart worksheet.")
            sheet = matches[0]
            if (sheet.max_row or 0) > 5001 or (sheet.max_column or 0) > 30:
                raise ValueError("Chart worksheet exceeds row or column limits.")
            return parse_rows(sheet.iter_rows(max_row=min(sheet.max_row or 5001, 5002), max_col=min(sheet.max_column or 30, 30), values_only=True))
        finally:
            book.close()
    if not name.endswith((".zip", ".csv")):
        raise ValueError("Choose ZIP, CSV or Excel (.xlsx).")
    if len(raw) > MAX_BYTES:
        raise ValueError("Chart exceeds 20 MB.")
    return parse_rows(csv.reader(io.StringIO(raw.decode("utf-8-sig"), newline=""), strict=True))

def parse_count(value):
    if value is None or str(value).strip() in ("", "-", "—", "–", "N/A", "n/a"):
        return None
    if isinstance(value, bool):
        raise ValueError("Boolean values are not indexing counts.")
    text = str(value).strip()
    if not re.fullmatch(r"(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\.0+)?", text):
        raise ValueError("Expected a nonnegative whole indexing count (for example 1234 or 1,234).")
    digits = text.split(".")[0].replace(",", "")
    if len(digits) > 10 or int(digits) > MAX_COUNT:
        raise ValueError("Indexing count exceeds the supported range.")
    return int(digits)

def parse_rows(rows):
    rows = iter(rows)
    headers = [str(value or "").strip().lower() for value in next(rows, ())]
    required = ("date", "indexed", "not indexed")
    if any(headers.count(key) != 1 for key in required):
        raise ValueError("Chart must contain Date, Indexed and Not indexed columns in English.")
    positions = [headers.index(key) for key in required]
    today = datetime.now(ZoneInfo("America/Los_Angeles")).date()
    latest = None
    seen = set()
    for index, row in enumerate(rows):
        if index >= 5000:
            raise ValueError("Too many chart rows.")
        if not any(value is not None and value != "" for value in row):
            continue
        if len(row) <= max(positions):
            raise ValueError("Incomplete chart row.")
        value, indexed, excluded = (row[i] for i in positions)
        if isinstance(value, datetime):
            day = value.date()
        elif isinstance(value, date):
            day = value
        else:
            day = date.fromisoformat(str(value).strip())
        if day > today or day in seen:
            raise ValueError("Future or duplicate report date.")
        seen.add(day)
        try:
            counts = [parse_count(indexed), parse_count(excluded)]
        except ValueError as exc:
            raise ValueError(f"Chart row {index + 2} ({day.isoformat()}): {exc}") from exc
        # Google can omit measurements on some dates. Never substitute zero.
        if any(count is None for count in counts):
            continue
        if latest is None or day.isoformat() > latest["report_date"]:
            latest = {"report_date": day.isoformat(), "indexed": counts[0], "not_indexed": counts[1]}
    if latest is None:
        raise ValueError("No dated row has both Indexed and Not indexed counts.")
    return latest
