/* File Location: shivanyams/src/components/portal/utils/outbound-utm.ts
 * Repository Commit: 194a9d5f2ff39e93e32c3bfc47c273e6c4244a24
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Safe outbound attribution; UI/CSS: 0. Browser verification pending.
 */
type Placement = "homepage_sidebar" | "post_sidebar" | "footer" | "post_important_links" | "guide_source" | "guide_inline" | "scheme_website" | "footer_social" | "directory";

// Exact public landing destinations only. Unknown hosts, deep service routes,
// identity portals, application forms and downloads remain untouched.
const publicLandingHosts = new Set([
  "uidai.gov.in", "www.uidai.gov.in", "maharashtra.gov.in", "www.maharashtra.gov.in",
  "mpsc.gov.in", "ssc.gov.in", "upsc.gov.in", "www.upsc.gov.in",
  "rrbcdg.gov.in", "www.rrbcdg.gov.in", "ibps.in", "www.ibps.in",
  "ncs.gov.in", "www.ncs.gov.in", "cetcell.mahacet.org",
  "mahaswayam.gov.in", "www.mahaswayam.gov.in", "mahadiscom.in", "www.mahadiscom.in",
  "myscheme.gov.in", "www.myscheme.gov.in", "dgps.maharashtra.gov.in",
  "epfindia.gov.in", "www.epfindia.gov.in", "pmkisan.gov.in", "www.pmkisan.gov.in",
  "parivahan.gov.in", "eshram.gov.in", "www.digilocker.gov.in",
  "digilocker.gov.in", "swavlambancard.gov.in", "www.swavlambancard.gov.in",
]);
const publicSocialProfiles = new Set([
  "www.youtube.com/@Shivanya-MS", "www.instagram.com/shivanyams",
  "www.threads.net/@shivanyams", "x.com/shivanyams",
  "whatsapp.com/channel/0029VbCnsGAJpe8iDaN4qM3g",
  "www.facebook.com/profile.php",
]);

export function withOutboundUtm(href: string, placement: Placement): string {
  let url: URL;
  try { url = new URL(href); } catch { return href; }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return href;
  const path = url.pathname.replace(/\/$/, "");
  const social = placement === "footer_social" && publicSocialProfiles.has(url.hostname + path);
  if (!social && !(publicLandingHosts.has(url.hostname) && path === "")) return href;
  // Unknown query keys might be signatures, session tokens or required state.
  // A known public Facebook profile ID is the sole non-UTM exception.
  for (const key of url.searchParams.keys()) {
    if (!/^utm_(source|medium|campaign|content|term|id|source_platform|creative_format|marketing_tactic)$/i.test(key) &&
        !(social && url.hostname === "www.facebook.com" && key === "id" && url.searchParams.getAll("id").length === 1 && url.searchParams.get("id") === "61596321414691")) return href;
  }
  // Leave hash-based application routes untouched; ordinary anchors are safe.
  if (url.hash && !/^#[a-zA-Z][a-zA-Z0-9_-]*$/.test(url.hash)) return href;
  // If another campaign already owns the source, avoid mixing attribution.
  const keys = [...url.searchParams.keys()].map(key => key.toLowerCase());
  if (keys.includes("utm_source") && ![...url.searchParams.entries()].some(([key, value]) => key.toLowerCase() === "utm_source" && value === "shivanyams.com")) return href;
  const campaign = placement === "footer_social" ? "social_links" :
    ["homepage_sidebar", "post_sidebar", "footer", "directory"].includes(placement) ? "useful_links" :
    placement === "post_important_links" ? "important_links" : "post_links";
  const tags = { utm_source: "shivanyams.com", utm_medium: "referral", utm_campaign: campaign, utm_content: placement };
  const additions = Object.entries(tags).filter(([key]) => !keys.includes(key));
  if (!additions.length) return href;
  // Append without reserializing existing query values or changing the fragment.
  const hashIndex = href.indexOf("#");
  const base = hashIndex < 0 ? href : href.slice(0, hashIndex);
  const fragment = hashIndex < 0 ? "" : href.slice(hashIndex);
  const separator = base.includes("?") ? (base.endsWith("?") || base.endsWith("&") ? "" : "&") : "?";
  return base + separator + new URLSearchParams(additions).toString() + fragment;
}
