/** Classify explicit public link interactions without sending target URLs or text. */
export function ga4LinkEvent(href: string, origin: string, purpose = "", download = false): string | null {
  let url: URL;
  try { url = new URL(href, origin); } catch { return null; }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
  const external = url.origin !== origin;
  const pdf = /\.pdf$/i.test(url.pathname);
  if (external && ["whatsapp.com", "www.whatsapp.com"].includes(url.hostname) && /^\/channel\/[^/]+\/?$/.test(url.pathname)) return "whatsapp_channel_click";
  if (external && purpose === "apply") return "official_apply_click";
  if (external && purpose === "notification" && pdf) return "notification_pdf_click";
  if (external && purpose === "website") return "official_website_click";
  if (pdf || (download && external)) return "portal_download_click";
  return null;
}

export function ga4LinkPurpose(label: string): string {
  const value = label.trim().toLowerCase();
  if (/^(apply online|online application|application link|ऑनलाइन अर्ज|ऑनलाइन आवेदन)$/.test(value)) return "apply";
  if (/^(official notification(?: pdf)?|notification pdf|official advertisement|अधिकृत जाहिरात|आधिकारिक अधिसूचना)$/.test(value)) return "notification";
  if (/^(official website|अधिकृत संकेतस्थळ|आधिकारिक वेबसाइट)$/.test(value)) return "website";
  return "";
}
