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
import { getLocalizedPostTitle, usePortalData } from "../portal/data/portal-data";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { getBaseText } from "../../i18n/dictionaries/base";
import { ArrowRightIcon } from "shivanya-ui";
function createVideoPostSlug(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

function getYouTubeThumbnail(url?: string | null): string | null {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    let videoId: string | null = null;

    if (host === "youtu.be") {
      videoId = parsed.pathname.split("/").filter(Boolean)[0] || null;
    } else if (["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)) {
      if (parsed.pathname === "/watch") {
        videoId = parsed.searchParams.get("v");
      } else {
        const parts = parsed.pathname.split("/").filter(Boolean);
        if (["embed", "shorts", "live"].includes(parts[0]) && parts[1]) {
          videoId = parts[1];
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
          
          {getBaseText("videosHeroTitleLine1", language)}{" "}
          {getBaseText("videosHeroTitleLine2", language)}
        </h2>
        <a className="video-view-all" href="/videos">
          {getBaseText("videosViewAll", language)}
          <ArrowRightIcon size={15} />
        </a>
      </div>

      <div className="video-grid">
        {data.videos.slice(0, 4).map((video) => {
          const postSlug = video.slug || createVideoPostSlug(video.title);
          const thumbnail = video.thumbnail || getYouTubeThumbnail(video.url);

          return (
            <a
              className="video-card"
              key={video.id}
              href={`/videos/${postSlug}`}
            >
              <div
                className="video-thumb"
                style={{
                  backgroundImage: thumbnail
                    ? `linear-gradient(0deg, rgba(4,20,45,.62), transparent 65%), url("${thumbnail}")`
                    : "linear-gradient(135deg, #172b4d, #344f73)",
                }}
              >
                <span className="play-button">▶</span>
                <span className="video-time">Watch video</span>
              </div>

              <strong>{getLocalizedPostTitle(video, language)}</strong>

              <div className="video-tags">
                <span>{video.language}</span>
                <span>Guide</span>
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
}