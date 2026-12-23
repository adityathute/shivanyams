/** Legacy HTTPS images remain supported. Local HTTP is only for development. */
export function getArticleImageUrl(value?: string | null): string {
  try {
    const url = new URL(value?.trim() || "");
    if (url.username || url.password) return "";
    if (url.protocol === "https:" || (url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) return url.href;
  } catch { /* malformed or absent image */ }
  return "";
}
