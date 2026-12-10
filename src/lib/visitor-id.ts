const CANONICAL_KEY = "shivanyams-visitor-id";
const LEGACY_KEY = "shivanyams_visitor_id";

export function resolveVisitorId(storage: Pick<Storage, "getItem" | "setItem">, generate: () => string): string {
  const valid = (value: string | null) => value && value.trim() === value && value.length <= 128 ? value : "";
  try {
    const canonical = valid(storage.getItem(CANONICAL_KEY));
    const legacy = valid(storage.getItem(LEGACY_KEY));
    const id = canonical || legacy || generate();
    if (!canonical) storage.setItem(CANONICAL_KEY, id);
    // Preserve a distinct legacy value for future historical reconciliation.
    return id;
  } catch {
    // No durable identity: skip analytics rather than create a new ID per event.
    return "";
  }
}

export function getAnalyticsVisitorId(): string {
  if (typeof window === "undefined") return "";
  try {
    return resolveVisitorId(window.localStorage, () =>
      typeof window.crypto?.randomUUID === "function"
        ? window.crypto.randomUUID()
        : `visitor-${Date.now()}-${Math.random().toString(36).slice(2)}`
    );
  } catch {
    return "";
  }
}
