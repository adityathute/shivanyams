import type { Language } from "shivanya-i18n";

export function isPortalLanguage(value: unknown): value is Language {
  return value === "en" || value === "mr" || value === "hi";
}

export function readSavedLanguage(): Language | null {
  try {
    const cookie = document.cookie.split("; ").find(value => value.startsWith("shivanya-language="))?.slice("shivanya-language=".length);
    if (isPortalLanguage(cookie)) return cookie;
  } catch { /* Storage may still be available. */ }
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

// The published SDK uses credentialed requests. Share only a language hint
// with the sibling Auth host, leaving the main preference host-only.
export function persistLanguage(language: Language) {
  document.documentElement.lang = language;
  try {
    localStorage.setItem("shivanya-language", language);
  } catch { /* Browsers may block local storage independently of cookies. */ }
  try {
    const production = location.protocol === "https:" && /^(www\.)?shivanyams\.com$/.test(location.hostname);
    const options = "Path=/; Max-Age=31536000; SameSite=Lax";
    document.cookie = `shivanya-language=${language}; ${options}`;
    document.cookie = `shivanya-signup-language=${language}; ${options}${production ? "; Domain=shivanyams.com; Secure" : ""}`;
  } catch { /* Keep the in-memory choice when cookies are disabled. */ }
}

export function getRegistrationLanguage(): Language {
  return readSavedLanguage() ?? browserLanguage(navigator.languages || [navigator.language]);
}
