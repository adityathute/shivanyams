/*
 * File Location: shivanyams/src/components/videos/VideosPage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 7e7d3f9d1ada36a4f75b62110ddbd393af61794d
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Uses the shared VideoCard and excludes recognizable YouTube Shorts. Static review complete; build and browser regression checks pending.
 */
"use client";

import { useMemo } from "react";
import Link from "next/link";
import type { Language } from "shivanya-i18n";
import { VideosCharacters } from "./VideosCharacters";
import { getLocalizedPostTitle, usePortalData, useRefreshPortalDataOnMount } from "../portal/data/portal-data";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { PortalFooter } from "../portal/layout/footer/PortalFooter";
import { baseDictionary, getBaseText } from "../../i18n/dictionaries/base";
import { PortalEmptyState } from "../portal/category/PortalEmptyState";
import {
  createVideoPostSlug,
  getRegularVideos,
  VideoCard,
} from "./VideoCard";

import "./../../styles/legacy/components/videos/VideosPage.css";

export function VideosPage() {
  useRefreshPortalDataOnMount();

  const { data } = usePortalData();
  const { language } = usePortalLanguage();

  const t = (key: keyof typeof baseDictionary) =>
    getBaseText(key, language as Language);

  const videos = useMemo(() => getRegularVideos(data.videos), [data.videos]);

  const popularTags = useMemo(() => {
    const regularVideoIds = new Set(videos.map((video) => video.id));
    const counts = new Map<string, number>();

    data.items
      .filter((item) => item.type === "video" && regularVideoIds.has(item.id))
      .forEach((item) => {
        (Array.isArray(item.tags) ? item.tags : []).forEach((tag) => {
          const cleanTag = String(tag || "").trim();
          if (!cleanTag) return;
          const normalized = cleanTag.toLocaleLowerCase();
          counts.set(normalized, (counts.get(normalized) || 0) + 1);
        });
      });

    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10)
      .map(([tag]) => tag);
  }, [data.items, videos]);

  return (
    <>
      <main className="videos-page">
        <section className="videos-hero">
          <div className="videos-hero-content">
            <span className="videos-eyebrow">
              {t("videosEyebrow")}
            </span>

            <h1>
              {t("videosHeroTitleLine1")}
              <br />
              {t("videosHeroTitleLine2")}
            </h1>

            <p>{t("videosHeroDescription")}</p>

            {popularTags.length > 0 ? (
              <div className="videos-popular-tags portal-post-taxonomy" aria-label="Popular video tags">
                {popularTags.map((tag) => (
                  <Link className="portal-custom-tag" href={`/tags/${createVideoPostSlug(tag)}`} key={tag}>{tag}</Link>
                ))}
              </div>
            ) : null}
          </div>

          <div className="videos-hero-art" aria-hidden="true">
            <VideosCharacters />
          </div>
        </section>

        <section className="videos-panel">
          <header className="videos-panel-header">
            <h2>{t("latestVideosGuides")}</h2>

            <span>
              {videos.length} {t("videosCount")}
            </span>
          </header>

          {data.loading && videos.length === 0 && (
            <div className="videos-grid videos-skeleton-grid" aria-label="Loading videos" aria-busy="true">
              {Array.from({ length: 4 }, (_, index) => (
                <div className="videos-skeleton-card" key={index} aria-hidden="true">
                  <span className="videos-skeleton-thumbnail" />
                  <span className="videos-skeleton-line videos-skeleton-tag" />
                  <span className="videos-skeleton-line videos-skeleton-title" />
                  <span className="videos-skeleton-line videos-skeleton-title-short" />
                </div>
              ))}
            </div>
          )}

          {!data.loading && data.failedTypes?.includes("video") && data.error && (
            <div className="videos-empty">
              {data.error}
            </div>
          )}

          {videos.length > 0 && (
            <div className="videos-grid">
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
          )}

          {!data.loading && videos.length === 0 && !data.failedTypes?.includes("video") && (
            <PortalEmptyState title={language === "mr" ? "व्हिडिओ उपलब्ध नाहीत" : language === "hi" ? "अभी वीडियो उपलब्ध नहीं हैं" : "No videos available"} description={language === "mr" ? "नवीन व्हिडिओ प्रकाशित झाल्यावर येथे दिसतील." : language === "hi" ? "नए वीडियो प्रकाशित होते ही यहाँ दिखाई देंगे।" : "New videos will appear here as soon as they are published."} icon="▶" />
          )}
        </section>
      </main>

      <PortalFooter />
    </>
  );
}
