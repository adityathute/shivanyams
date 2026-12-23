/*
 * File Location: shivanyams/src/components/videos/VideoCard.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: fc248b843f5f34b598864dace63b01da5f9da495
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared video listing card and URL-based availability filter for regular videos and Shorts; exported language label normalization reused by related videos. Optional VideoCardKeywords uses SDK Badge and measures complete tag widths for one desktop/tablet row or two mobile rows. UI audit: SDK (4): Badge, Card, Image, VideoIcon; app-local (2): CategoryBadge, VideoCardKeywords; Next.js (1): Link. CSS mapping: organized VideoCard.css (36 blocks, 32 distinct). SDK Card/Badge inspected at 2328d98f78c231958c06d45f5c19b747d467ef8d (shivanya-ui 1.1.1). Runtime, accessibility and responsive verification pending.
 */
"use client";

import Link from "next/link";
import { preconnect } from "react-dom";
import { useLayoutEffect, useRef, useState } from "react";
import { getCanonicalYouTubeThumbnail, getVideoCardThumbnail, validVideoUrl } from "../../lib/video-availability";
import type { Language } from "shivanya-i18n";
import { Badge, Card, Image, VideoIcon } from "shivanya-ui";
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
  showKeywords?: boolean;
  priority?: boolean;
};

export function getAvailableVideos(videos: Video[]) {
  return videos.filter((video) => Boolean(validVideoUrl(video.url) || validVideoUrl(video.embed_url)));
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

function VideoCardKeywords({ tags }: { tags: string[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const container = ref.current;
    if (!container) return;

    const mobile = window.matchMedia("(max-width: 760px)");
    let active = true;
    const fit = () => {
      if (!active) return;
      const badges = Array.from(container.children) as HTMLElement[];
      const width = container.clientWidth;
      const gap = Number.parseFloat(getComputedStyle(container).columnGap) || 0;
      const maxRows = mobile.matches ? 2 : 1;

      // Measure every complete badge at its natural width, including hidden badges.
      badges.forEach((badge) => { badge.hidden = false; });
      const widths = badges.map((badge) => badge.getBoundingClientRect().width);
      let row = 1;
      let used = 0;

      badges.forEach((badge, index) => {
        const badgeWidth = widths[index];
        if (badgeWidth > width) {
          badge.hidden = true;
          return;
        }
        const required = badgeWidth + (used ? gap : 0);
        if (used + required > width) {
          if (row === maxRows) {
            badge.hidden = true;
            return;
          }
          row += 1;
          used = 0;
        }
        used += badgeWidth + (used ? gap : 0);
      });

      container.dataset.fitted = "true";
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    mobile.addEventListener("change", fit);
    document.fonts?.ready.then(fit);
    document.fonts?.addEventListener("loadingdone", fit);

    return () => {
      active = false;
      observer.disconnect();
      mobile.removeEventListener("change", fit);
      document.fonts?.removeEventListener("loadingdone", fit);
    };
  }, [tags]);

  const labels = [...new Set(tags.map((tag) => tag.trim()).filter(Boolean).map((tag) =>
    tag.startsWith("#") ? tag : `#${tag}`,
  ))];

  if (!labels.length) return null;

  return (
    <div className="video-library-card-keywords" ref={ref}>
      {labels.map((tag) => (
        <Badge key={tag} variant="outline" size="sm" rounded>{tag}</Badge>
      ))}
    </div>
  );
}

export function VideoCard({ video, item, language, showKeywords = false, priority = false }: VideoCardProps) {
  const availableLanguages = getVideoLanguageLabels(video.language || "");
  const title = getLocalizedPostTitle(video, language);
  const thumbnail = getVideoCardThumbnail(video.thumbnail, video.url, video.embed_url);
  const [failedThumbnail, setFailedThumbnail] = useState<string | null>(null);
  const canonical = thumbnail ? getCanonicalYouTubeThumbnail(thumbnail) : null;
  const [failedCache, setFailedCache] = useState<string | null>(null);
  // Opt-in after the maintenance command has populated the cache. Use it only
  // for the priority thumbnail, leaving custom and lower-priority sources alone.
  const cacheSource = priority && canonical && process.env.NEXT_PUBLIC_VIDEO_THUMBNAIL_CACHE === "1"
    ? "/video-thumbnails/" + new URL(canonical).pathname.split("/")[2] + ".jpg" : null;
  const source = cacheSource && failedCache !== cacheSource ? cacheSource : thumbnail;
  if (priority && canonical && source === thumbnail) preconnect("https://i.ytimg.com");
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
      prefetch={false}
      className="video-library-card-link"
      href={`/videos/${slug}`}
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
            {thumbnail && failedThumbnail !== thumbnail ? (
              <Image
                className="video-library-card-image"
                src={source || thumbnail}
                onError={() => {
                  if (cacheSource && source === cacheSource) setFailedCache(cacheSource);
                  else setFailedThumbnail(thumbnail);
                }}
                alt=""
                role="presentation"
                aria-hidden="true"
                aria-label={undefined}
                width={480}
                height={270}
                fit="cover"
                loading={priority ? "eager" : "lazy"}
                fetchPriority={priority ? "high" : undefined}
                decoding="async"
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
        {showKeywords && item?.tags?.length ? <VideoCardKeywords tags={item.tags} /> : null}
      </Card>
    </Link>
  );
}
