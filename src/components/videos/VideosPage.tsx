/*
 * File Location: shivanyams/src/components/videos/VideosPage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: d9934166a9608ecb8052ff71d3e993045171f233
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared VideoCard displays complete keyword badges with the existing responsive fitting behavior; mobile library uses one column at max-width 760px. Existing regular-video filtering, popular tags and pagination retained. UI audit: app-local (4): VideosCharacters, PortalFooter, PortalEmptyState, VideoCard; Next.js (1): Link; SDK components reused through VideoCard. CSS mapping: VideosPage.css (102 blocks, 71 distinct), shared organized VideoCard.css (36 blocks, 32 distinct). Browser and build regression checks pending.
 */
"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Language } from "shivanya-i18n";
import { VideosCharacters } from "./VideosCharacters";
import { usePortalData, useRefreshPortalDataOnMount } from "../portal/data/portal-data";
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

  const [requestedPage, setRequestedPage] = useState(1);
  const panelRef = useRef<HTMLElement>(null);
  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(videos.length / pageSize));
  const page = Math.min(requestedPage, totalPages);
  const pageVideos = videos.slice((page - 1) * pageSize, page * pageSize);

  if (requestedPage > totalPages) {
    setRequestedPage(totalPages);
  }

  const changePage = (nextPage: number) => {
    setRequestedPage(nextPage);
    panelRef.current?.scrollIntoView({ block: "start" });
  };
  const paginationLabels = language === "mr"
    ? { previous: "मागील", next: "पुढील", page: "पृष्ठ" }
    : language === "hi"
      ? { previous: "पिछला", next: "अगला", page: "पृष्ठ" }
      : { previous: "Previous", next: "Next", page: "Page" };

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

        <section className="videos-panel" ref={panelRef}>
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
              {pageVideos.map((video) => {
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
          )}

          {totalPages > 1 && (
            <nav aria-label={paginationLabels.page} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, padding: "12px 18px", marginTop: 24, borderTop: "1px solid #edf1f6", color: "#8492a4", fontSize: 10 }}>
              <span>
                {language === "mr" ? "दाखवत आहे" : language === "hi" ? "दिखा रहे हैं" : "Showing"} {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, videos.length)} {language === "mr" ? "एकूण" : language === "hi" ? "कुल" : "of"} {videos.length}
              </span>
              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <button type="button" disabled={page <= 1} onClick={() => changePage(page - 1)} style={{ border: "1px solid #dbe4f0", borderRadius: 6, background: "#fff", color: "#405571", padding: "7px 9px", fontSize: 10, fontWeight: 700, opacity: page <= 1 ? 0.4 : 1, cursor: page <= 1 ? "not-allowed" : "pointer" }}>{paginationLabels.previous}</button>
                <span aria-live="polite">{paginationLabels.page} {page} {language === "mr" ? "/" : language === "hi" ? "/" : "of"} {totalPages}</span>
                <button type="button" disabled={page >= totalPages} onClick={() => changePage(page + 1)} style={{ border: "1px solid #dbe4f0", borderRadius: 6, background: "#fff", color: "#405571", padding: "7px 9px", fontSize: 10, fontWeight: 700, opacity: page >= totalPages ? 0.4 : 1, cursor: page >= totalPages ? "not-allowed" : "pointer" }}>{paginationLabels.next}</button>
              </div>
            </nav>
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
