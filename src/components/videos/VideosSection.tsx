/*
 * File Location: shivanyams/src/components/videos/VideosSection.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 0526393d40e823f76ca51ae5202359f99427704f
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared homepage and post-detail video section; default homepage ordering preserved, optional most-viewed mode ranks eligible regular videos and shows up to four. UI audit: SDK (1): ArrowRightIcon; app-local (1): VideoCard; Next.js (1): Link. CSS: existing VideosSection.css and shared organized VideoCard.css; no new selectors. Runtime and responsive regression checks pending.
 */
"use client";

import Link from "next/link";
import "./../../styles/legacy/components/videos/VideosSection.css";
import { usePortalData } from "../portal/data/portal-data";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { getBaseText } from "../../i18n/dictionaries/base";
import { ArrowRightIcon } from "shivanya-ui";
import { getRegularVideos, VideoCard } from "./VideoCard";

export function VideosSection({ mostViewed = false }: { mostViewed?: boolean } = {}) {
  const { data } = usePortalData();
  const { language } = usePortalLanguage();
  const regularVideos = getRegularVideos(data.videos);
  const videos = (mostViewed
    ? regularVideos.sort((a, b) => (Number(b.views_count) || 0) - (Number(a.views_count) || 0))
    : regularVideos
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
            />
          );
        })}
      </div>
    </section>
  );
}
