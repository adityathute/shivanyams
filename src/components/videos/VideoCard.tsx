/*
 * File Location: shivanyams/src/components/videos/VideoCard.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 6a0b399308481aa15db7fba7f0736f8bbcb902f1
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared video listing card for homepage and video library; exported language label normalization reused by related videos. Static implementation review completed; runtime, accessibility and responsive verification pending.
 */
"use client";

import Link from "next/link";
import { getYouTubeThumbnail, validVideoUrl } from "../../lib/video-availability";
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
  return videos.filter((video) => !isYouTubeShort(video) && Boolean(validVideoUrl(video.url) || validVideoUrl(video.embed_url)));
}

export { getYouTubeThumbnail } from "../../lib/video-availability";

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

export function getVideoLanguageLabels(languages: string | readonly string[]): string[] {
  const languageNames: Record<string, string> = {
    en: "English", eng: "English", english: "English",
    mr: "Marathi", mar: "Marathi", marathi: "Marathi", "मराठी": "Marathi",
    hi: "Hindi", hin: "Hindi", hindi: "Hindi", "हिंदी": "Hindi", "हिन्दी": "Hindi",
  };
  const availableLanguages = [...new Set(
    (typeof languages === "string" ? languages : languages.join(",")).split(/[,;|]+/).map((entry) => {
      const value = entry.trim();
      const normalized = value.toLowerCase();
      return languageNames[normalized] || languageNames[normalized.split(/[-_]/)[0]] || value;
    }).filter(Boolean)
  )];
  const localizedLanguageNames: Record<string, string> = {
    English: "English", Marathi: "मराठी", Hindi: "हिंदी",
  };
  return availableLanguages.map((name) => localizedLanguageNames[name] || name);
}

export function VideoCard({ video, item, language }: VideoCardProps) {
  const availableLanguages = getVideoLanguageLabels(video.language || "");
  const title = getLocalizedPostTitle(video, language);
  const thumbnail = validVideoUrl(video.thumbnail) || getYouTubeThumbnail(video.url) || getYouTubeThumbnail(video.embed_url);
  const provider = getVideoProvider(video.url, video.embed_url);
  const slug = video.slug || createVideoPostSlug(video.title_en || video.title);
  const categoryLabel = item
    ? getLocalizedCategoryLabel(item, language)
    : language === "mr"
      ? "व्हिडिओ"
      : language === "hi"
        ? "वीडियो"
        : "Videos";

  if (!(validVideoUrl(video.url) || validVideoUrl(video.embed_url))) return null;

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
          <CategoryBadge category="videos" label={categoryLabel || "Videos"} icon={provider === "youtube" ? (
            <svg viewBox="0 0 30 22" width="12" height="12" aria-hidden="true">
              <rect x="1" y="2" width="28" height="18" rx="5" fill="#FF0033" />
              <path d="M13 7.25 20 11l-7 3.75z" fill="#fff" />
            </svg>
          ) : <VideoIcon />} />
          {availableLanguages.map((name) => (
            <span className="video-library-card-language" key={name}>{name}</span>
          ))}
        </div>
        <h3 className="video-library-card-title">{title}</h3>
      </Card>
    </Link>
  );
}
