"""Conservative three-way editorial merge; absent patch keys mean unchanged."""


def compare_fields(base, live, draft):
    known = isinstance(base, dict)
    base = base if known else {}
    missing = object()
    fields = []
    automatic = {}
    for key, proposed in sorted(draft.items()):
        current = live.get(key, missing)
        original = base.get(key, missing)
        if proposed == current:
            continue
        if known and proposed == original:
            continue
        if known and current == original:
            automatic[key] = proposed
            continue
        fields.append({"key": key, "draft": proposed, "live": None if current is missing else current,
                       "live_exists": current is not missing, "base": None if original is missing else original,
                       "base_exists": original is not missing, "base_known": known})
    return fields, automatic
