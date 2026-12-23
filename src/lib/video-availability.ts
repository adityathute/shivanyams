type VideoSource = {
  featured_image_url?: string | null;
  video_thumbnail_url?: string | null;
  video_details?: { video_url?: string | null; embed_url?: string | null; thumbnail_url?: string | null } | null;
};

export function validVideoUrl(value?: string | null): string {
  try {
    const url = new URL(value?.trim() || "");
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
}

export function getYouTubeThumbnail(url?: string | null): string | null {
  try {
    const parsed = new URL(validVideoUrl(url));
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    const parts = parsed.pathname.split("/").filter(Boolean);
    const id = host === "youtu.be" ? parts[0] : ["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)
      ? parsed.pathname === "/watch" ? parsed.searchParams.get("v") : ["embed", "shorts", "live"].includes(parts[0]) ? parts[1] : null
      : null;
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
  } catch { return null; }
}

/** Normalize only standard YouTube thumbnail URLs to the direct image CDN. */
export function getCanonicalYouTubeThumbnail(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.port || url.username || url.password || url.search || url.hash
      || !["i.ytimg.com", "img.youtube.com"].includes(url.hostname)
      || !/^\/vi\/[A-Za-z0-9_-]{11}\/hqdefault\.jpg$/.test(url.pathname)) return null;
    return `https://i.ytimg.com${url.pathname}`;
  } catch {
    return null;
  }
}

/** Preserve explicit custom thumbnails; never route external URLs through the
 * Next image optimizer. The provider CDN serves its own standard JPEGs. */
export function getVideoCardThumbnail(thumbnail?: string | null, url?: string | null, embed?: string | null): string | null {
  const source = validVideoUrl(thumbnail) || getYouTubeThumbnail(url) || getYouTubeThumbnail(embed);
  return source ? getCanonicalYouTubeThumbnail(source) || source : null;
}

export function getVideoThumbnail(post: VideoSource): string {
  return validVideoUrl(post.video_details?.thumbnail_url) || validVideoUrl(post.featured_image_url) || validVideoUrl(post.video_thumbnail_url) || getYouTubeThumbnail(post.video_details?.video_url) || getYouTubeThumbnail(post.video_details?.embed_url) || "";
}

export function isPublicVideoAvailable(post: VideoSource): boolean {
  return Boolean(validVideoUrl(post.video_details?.video_url) || validVideoUrl(post.video_details?.embed_url));
}

// A date-only ISO value preserves the provider's known publication day without
// inventing a time or timezone. Missing or malformed dates are not eligible.
export function isVerifiedVideoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// The public date and VideoObject share the same original provider date.
export function getVideoPublicationDate(category: string, value: unknown): string | null {
  return category === "videos" && isVerifiedVideoDate(value) ? value : null;
}

/** An exact provider timestamp, not a date-only value expanded to midnight. */
export function isVerifiedVideoTimestamp(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^([1-9]\d{3}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,6})?(Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/.exec(value);
  if (!match || !isVerifiedVideoDate(match[1]) || match[3] === "-00:00" || (/^[+-]14:/.test(match[3]) && !match[3].endsWith(":00"))) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && time <= Date.now();
}

export function getVideoPublicationTimestamp(category: string, date: unknown, timestamp: unknown): string | null {
  return category === "videos" && isVerifiedVideoTimestamp(timestamp) && (!date || date === timestamp.slice(0, 10)) ? timestamp : null;
}

/** Privacy-enhanced inline player. Optional activity measurement is separately gated. */
export function getInlineYouTubePlayerUrl(src: string, origin?: string): string {
  const url = new URL(src);
  url.searchParams.delete("autoplay");
  url.searchParams.delete("mute");
  url.searchParams.set("enablejsapi", "1");
  if (origin) url.searchParams.set("origin", origin);
  return url.toString();
}

type VideoStructuredDataInput = {
  name: string;
  description: string;
  thumbnailUrl?: string | null;
  uploadDate?: string | null;
  embedUrl?: string | null;
  contentUrl?: string | null;
  pageUrl: string;
};

export function buildVideoStructuredData(input: VideoStructuredDataInput) {
  const name = input.name.trim();
  const description = input.description.trim();
  const thumbnail = validVideoUrl(input.thumbnailUrl);
  const embed = validVideoUrl(input.embedUrl);
  const content = validVideoUrl(input.contentUrl);
  const page = validVideoUrl(input.pageUrl);
  if (!name || !description || !thumbnail || !page || (!embed && !content) || !isVerifiedVideoTimestamp(input.uploadDate)) return null;
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name,
    description,
    thumbnailUrl: [thumbnail],
    uploadDate: input.uploadDate,
    ...(embed ? { embedUrl: embed } : {}),
    ...(content ? { contentUrl: content } : {}),
    mainEntityOfPage: page,
  };
}
