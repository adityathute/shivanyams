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

import { useEffect, useMemo, useRef, useState } from "react";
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

  useEffect(() => {
    if (requestedPage > totalPages) setRequestedPage(totalPages);
  }, [requestedPage, totalPages]);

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
                  />
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <nav aria-label={paginationLabels.page} style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 8, marginTop: 24 }}>
              <button type="button" disabled={page === 1} onClick={() => changePage(page - 1)} style={{ padding: "8px 12px", border: "1px solid currentColor", borderRadius: 6, color: "inherit", background: "transparent", opacity: page === 1 ? 0.45 : 1, cursor: page === 1 ? "default" : "pointer" }}>
                {paginationLabels.previous}
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1)
                .filter((number) => number === 1 || number === totalPages || Math.abs(number - page) <= 1)
                .map((number, index, visiblePages) => (
                  <span key={number} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    {index > 0 && number - visiblePages[index - 1] > 1 && <span aria-hidden="true">…</span>}
                    <button type="button" aria-current={number === page ? "page" : undefined} aria-label={paginationLabels.page + " " + number} onClick={() => changePage(number)} style={{ minWidth: 36, padding: "8px 10px", border: "1px solid currentColor", borderRadius: 6, color: number === page ? "#fff" : "inherit", background: number === page ? "var(--shivanya-color-royal0, #963BFF)" : "transparent", cursor: "pointer" }}>
                      {number}
                    </button>
                  </span>
                ))}
              <button type="button" disabled={page === totalPages} onClick={() => changePage(page + 1)} style={{ padding: "8px 12px", border: "1px solid currentColor", borderRadius: 6, color: "inherit", background: "transparent", opacity: page === totalPages ? 0.45 : 1, cursor: page === totalPages ? "default" : "pointer" }}>
                {paginationLabels.next}
              </button>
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
