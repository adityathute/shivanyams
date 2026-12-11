import type { Language } from "shivanya-i18n";

export function isPortalLanguage(value: unknown): value is Language {
  return value === "en" || value === "mr" || value === "hi";
}

export function readSavedLanguage(): Language | null {
  const cookie = document.cookie.split("; ").find(value => value.startsWith("shivanya-language="))?.slice("shivanya-language=".length);
  if (isPortalLanguage(cookie)) return cookie;
  try {
    const stored = localStorage.getItem("shivanya-language");
    return isPortalLanguage(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function browserLanguage(languages: readonly string[]): Language {
  for (const locale of languages) {
    const code = locale.toLowerCase().split("-")[0];
    if (isPortalLanguage(code)) return code;
  }
  return "en";
}

export async function detectVisitorLanguage(url: string, signal: AbortSignal): Promise<Language | null> {
  try {
    const response = await fetch(url, {
      credentials: "omit",
      cache: "no-store",
      signal: AbortSignal.any([signal, AbortSignal.timeout(2500)]),
    });
    if (!response.ok) return null;
    const data = await response.json();
    return isPortalLanguage(data.language) ? data.language : null;
  } catch {
    return null;
  }
}
