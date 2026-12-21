// Advertising is opt-in at build time and limited to canonical public articles.
export const ADSENSE_PUBLISHER_ID = "ca-pub-5281001529230934";
export const ADSENSE_TAG_ID = "shivanyams-adsense-tag";
export const ADSENSE_TAG_URL = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_PUBLISHER_ID}`;

const ARTICLE_CATEGORIES = new Set(["jobs", "schemes", "exams", "admit-cards", "results", "guides"]);

export function getAdSenseConfig(input: {
  enabled?: string;
  cmpReady?: string;
  slotId?: string;
}): { slotId: string } | null {
  const slotId = input.slotId?.trim() ?? "";
  if (input.enabled !== "true" || input.cmpReady !== "true" || !/^\d{10}$/.test(slotId)) return null;
  return { slotId };
}

export function isAdSenseArticlePath(pathname: string): boolean {
  const parts = pathname.split("/");
  if (parts.length !== 3 || parts[0] !== "" || !ARTICLE_CATEGORIES.has(parts[1])) return false;
  try {
    const slug = decodeURIComponent(parts[2]);
    return Boolean(slug) && slug !== "." && slug !== ".." &&
      !/[\/\\?#\s]/.test(slug) && !(parts[1] === "jobs" && slug === "related");
  } catch {
    return false;
  }
}

export function isAdSenseEligibleLocation(location: {
  origin: string;
  pathname: string;
  search: string;
}): boolean {
  // No real ad calls on localhost, preview hosts or query-bearing URLs.
  return location.origin === "https://www.shivanyams.com" &&
    location.search === "" && isAdSenseArticlePath(location.pathname);
}
