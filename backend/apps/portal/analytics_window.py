"""Explorer-only rolling and IST calendar reporting windows."""
from .staff_statistics import period_bounds as calendar_bounds
from .statistics_records import record_window as rolling_window


def record_window(params):
    period = params.get("period", "30")
    if period not in ("today", "week", "month", "year"):
        return rolling_window(params)
    # Reuse the timestamp validation without broadening the existing admin records API.
    _, _, end = rolling_window({"period": "all", "as_of": params["as_of"]} if "as_of" in params else {"period": "all"})
    lower, upper = calendar_bounds(period, end)
    return period, lower, upper
