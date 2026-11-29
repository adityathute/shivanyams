/*
 * File Location: shivanyams/src/components/videos/VideoCard.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: a3e802f7ba90b45a1d57fd180d9672e768de93fd
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared video listing card for homepage and video library. Static implementation review completed; runtime, accessibility and responsive verification pending.
 */
"use client";

import Link from "next/link";
import type { Language } from "shivanya-i18n";
import { Card, Image, VideoIcon } from "shivanya-ui";
import { CategoryBadge, getLocalizedCategoryLabel } from "../portal/category/CategoryGrid";
import {
  getLocalizedPostTitle,
  type Item,
  type Video,
} from "../portal/data/portal-data";
import { getBaseText } from "../../i18n/dictionaries/base";

type VideoCardProps = {
  video: Video;
  item?: Item;
  language: Language;
};

export function isYouTubeShort(video: Pick<Video, "url" | "embed_url">) {
  return [video.url, video.embed_url].some((value) => {
    if (!value) return false;

    try {
      const parsed = new URL(value);
      return /(^|\/)shorts(\/|$)/i.test(parsed.pathname);
    } catch {
      return /(^|\/)shorts(\/|$)/i.test(value);
    }
  });
}

export function getRegularVideos(videos: Video[]) {
  return videos.filter((video) => !isYouTubeShort(video));
}

export function getYouTubeThumbnail(url?: string | null): string | null {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    let videoId: string | null = null;

    if (host === "youtu.be") {
      videoId = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (
      ["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)
    ) {
      if (parsed.pathname === "/watch") {
        videoId = parsed.searchParams.get("v");
      } else {
        const segments = parsed.pathname.split("/").filter(Boolean);
        if (["embed", "shorts", "live"].includes(segments[0]) && segments[1]) {
          videoId = segments[1];
        }
      }
    }

    return videoId && /^[A-Za-z0-9_-]{11}$/.test(videoId)
      ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
      : null;
  } catch {
    return null;
  }
}

export function getVideoProvider(...urls: (string | null | undefined)[]): "youtube" | "other" {
  const youtubeHosts = [
    "youtube.com",
    "m.youtube.com",
    "youtu.be",
    "youtube-nocookie.com",
  ];

  return urls.some((url) => {
    if (!url) return false;
    try {
      const rawHostname = new URL(url).hostname.toLowerCase();
      const hostname = rawHostname.startsWith("www.") ? rawHostname.slice(4) : rawHostname;
      return youtubeHosts.includes(hostname);
    } catch {
      return false;
    }
  })
    ? "youtube"
    : "other";
}

export function createVideoPostSlug(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

export function VideoCard({ video, item, language }: VideoCardProps) {
  const title = getLocalizedPostTitle(video, language);
  const thumbnail = video.thumbnail || getYouTubeThumbnail(video.url || video.embed_url);
  const provider = getVideoProvider(video.url, video.embed_url);
  const slug = video.slug || createVideoPostSlug(video.title_en || video.title);
  const categoryLabel = item
    ? getLocalizedCategoryLabel(item, language)
    : language === "mr"
      ? "व्हिडिओ"
      : language === "hi"
        ? "वीडियो"
        : "Videos";

  return (
    <Link
      className="video-library-card-link"
      href={`/videos/${slug}`}
      aria-label={title}
      title={title}
    >
      <Card
        as="article"
        className="video-library-card"
        variant="outlined"
        padding="none"
        radius="lg"
        shadow="none"
        hoverable
        media={
          <div className="video-library-card-thumbnail">
            {thumbnail ? (
              <Image
                className="video-library-card-image"
                src={thumbnail}
                alt={title}
                fit="cover"
                loading="lazy"
              />
            ) : (
              <span className="video-library-card-thumbnail-fallback" aria-hidden="true" />
            )}
            <span
              className={`video-library-card-play video-library-card-provider-icon video-library-card-provider-icon--${provider}`}
              aria-label={provider === "youtube" ? "YouTube video" : "Video"}
              title={provider === "youtube" ? "YouTube" : "Video"}
            >
              {provider === "youtube" ? (
                <svg
                  className="video-library-card-youtube-logo"
                  viewBox="0 0 30 22"
                  width="30"
                  height="22"
                  role="img"
                  aria-label="YouTube"
                >
                  <rect x="1" y="2" width="28" height="18" rx="5" fill="#FF0033" />
                  <path d="M13 7.25 20 11l-7 3.75z" fill="#fff" />
                </svg>
              ) : (
                <VideoIcon size={25} />
              )}
            </span>
            <span className="video-library-card-watch">
              {getBaseText("watchVideo", language)}
            </span>
          </div>
        }
      >
        <div className="video-library-card-tags">
          <CategoryBadge category="videos" label={categoryLabel || "Videos"} />
          {video.language ? (
            <span className="video-library-card-language">{video.language}</span>
          ) : null}
        </div>
        <h3 className="video-library-card-title">{title}</h3>
      </Card>
    </Link>
  );
}
