/*
 * File Location: shivanyams/src/components/videos/VideosSection.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: b612d5108d32d685d753a30f82978d6295a319c9
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Homepage video section uses the shared VideoCard and excludes recognizable YouTube Shorts. Static review complete; build and browser regression checks pending.
 */
"use client";

import Link from "next/link";
import "./../../styles/legacy/components/videos/VideosSection.css";
import { usePortalData } from "../portal/data/portal-data";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { getBaseText } from "../../i18n/dictionaries/base";
import { ArrowRightIcon } from "shivanya-ui";
import { getRegularVideos, VideoCard } from "./VideoCard";

export function VideosSection() {
  const { data } = usePortalData();
  const { language } = usePortalLanguage();
  const videos = getRegularVideos(data.videos).slice(0, 4);

  if (videos.length === 0) {
    return null;
  }

  return (
    <section className="video-section panel" id="videos">
      <div className="section-heading">
        <h2>
          {getBaseText("videosHeroTitleLine1", language)}{" "}
          {getBaseText("videosHeroTitleLine2", language)}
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
