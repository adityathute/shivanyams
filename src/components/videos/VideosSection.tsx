/*
 * File Location: shivanyams/src/components/videos/VideosSection.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: fc248b843f5f34b598864dace63b01da5f9da495
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared homepage and post-detail video section; homepage ranks eligible videos, including Shorts, by latest public publication/update timestamp (recency helper reused by video library); optional most-viewed mode retains descending view-count ranking. Both show up to four, with optional complete keyword badges and one card per mobile row. UI audit: SDK (1): ArrowRightIcon; app-local (1): VideoCard; Next.js (1): Link. CSS: VideosSection.css (21 blocks, 15 distinct) and organized VideoCard.css (36 blocks, 32 distinct). Runtime and responsive regression checks pending.
 */
"use client";

import Link from "next/link";
import "./../../styles/legacy/components/videos/VideosSection.css";
import { usePortalData, type Video } from "../portal/data/portal-data";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { getBaseText } from "../../i18n/dictionaries/base";
import { ArrowRightIcon } from "shivanya-ui";
import { getAvailableVideos, VideoCard } from "./VideoCard";

export function getVideoRecency(video: Video): number {
  return Math.max(
    Date.parse(video.published_at || "") || 0,
    Date.parse(video.updated_at || "") || 0,
  ) || Date.parse(video.date || "") || 0;
}

export function VideosSection({ mostViewed = false }: { mostViewed?: boolean } = {}) {
  const { data } = usePortalData();
  const { language } = usePortalLanguage();
  const availableVideos = getAvailableVideos(data.videos);
  const videos = (mostViewed
    ? availableVideos.sort((a, b) => (Number(b.views_count) || 0) - (Number(a.views_count) || 0))
    : availableVideos.sort((a, b) => getVideoRecency(b) - getVideoRecency(a))
  ).slice(0, 4);

  if (videos.length === 0) {
    return null;
  }

  return (
    <section className="video-section panel" id={mostViewed ? "most-viewed-videos" : "videos"}>
      <div className="section-heading">
        <h2>
          {mostViewed ? getBaseText("mostViewedVideos", language) : (
            <>
              {getBaseText("videosHeroTitleLine1", language)}{" "}
              {getBaseText("videosHeroTitleLine2", language)}
            </>
          )}
        </h2>
        <Link className="video-view-all" href="/videos">
          {getBaseText("videosViewAll", language)}
          <ArrowRightIcon size={15} />
        </Link>
      </div>

      <div className="video-grid">
        {videos.map((video) => {
          const videoItem = data.items.find((item) => item.id === video.id);

          return (
            <VideoCard
              key={video.id}
              video={video}
              item={videoItem}
              language={language}
              showKeywords
            />
          );
        })}
      </div>
    </section>
  );
}
