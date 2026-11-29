/*
 * File Location: shivanyams/src/components/videos/VideosSection.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: a3e802f7ba90b45a1d57fd180d9672e768de93fd
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Batch 21 audit; review complete, follow-up work remains tracked in PROJECT_STRUCTURE.md.
 */
"use client";

import "./../../styles/legacy/components/videos/VideosSection.css";
import { usePortalData } from "../portal/data/portal-data";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { getBaseText } from "../../i18n/dictionaries/base";
import { ArrowRightIcon, VideoIcon } from "shivanya-ui";

export function VideosSection() {
  const { data } = usePortalData();
  const { language } = usePortalLanguage();

  if (!data.videos || data.videos.length === 0) {
    return null;
  }

  return (
    <section className="video-section panel" id="videos">
      <div className="section-heading">
        <h2>
          <span className="video-section-icon"><VideoIcon size={16} /></span>
          {getBaseText("videosHeroTitleLine1", language)}{" "}
          {getBaseText("videosHeroTitleLine2", language)}
        </h2>
        <a className="video-view-all" href="/videos">
          {getBaseText("videosViewAll", language)}
          <ArrowRightIcon size={15} />
        </a>
      </div>

      <div className="video-grid">
        {data.videos.slice(0, 4).map((video) => (
          <a
            className="video-card"
            key={video.id}
            href={video.url || "#videos"}
            target={video.url ? "_blank" : undefined}
            rel={video.url ? "noreferrer" : undefined}
            onClick={(event) => {
              if (!video.url) {
                event.preventDefault();
                window.alert("या व्हिडिओची YouTube लिंक Admin पॅनेलमधून जोडा.");
              }
            }}
          >
            <div
              className="video-thumb"
              style={{
                backgroundImage: `linear-gradient(0deg, rgba(4,20,45,.62), transparent 65%), url("${video.thumbnail}")`,
              }}
            >
              <span className="play-button">▶</span>
              <span className="video-time">Watch video</span>
            </div>

            <strong>{video.title}</strong>

            <div className="video-tags">
              <span>{video.language}</span>
              <span>Guide</span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}