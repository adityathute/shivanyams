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

export function getVideoThumbnail(post: VideoSource): string {
  return validVideoUrl(post.video_details?.thumbnail_url) || validVideoUrl(post.featured_image_url) || validVideoUrl(post.video_thumbnail_url) || getYouTubeThumbnail(post.video_details?.video_url) || getYouTubeThumbnail(post.video_details?.embed_url) || "";
}

export function isPublicVideoAvailable(post: VideoSource): boolean {
  return Boolean((validVideoUrl(post.video_details?.video_url) || validVideoUrl(post.video_details?.embed_url)) && getVideoThumbnail(post));
}
