/*
 * File Location: shivanyams/src/components/portal/post/GlobalNotFoundPage.tsx
 * Reference Repositories: shivanya-sdk (read-only); shivanya-auth (read-only).
 * Repository Commit: 7aa16271ed9fcc53878a80a524f50f046071a4e3
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Existing CategoryGrid, PortalContentNotFound, NewsletterSubscribeButton, PortalFooter and Next.js Link retained. Recommendation sidebar and resize observer only mount when eligible posts exist. Newsletter remains available below the full-width hero when necessary. Browser/build pending.
 */
"use client";

import Link from "next/link";
import { useLayoutEffect, useMemo, useRef } from "react";
import { usePortalData, getLocalizedPostTitle } from "../data/portal-data";
import { usePortalLanguage } from "../context/PortalLanguageContext";
import { CategoryGrid } from "../category/CategoryGrid";
import { PortalFooter } from "../layout/footer/PortalFooter";
import { PortalContentNotFound } from "./PortalContentNotFound";
import { NewsletterSubscribeButton } from "./NewsletterSubscribeButton";
import { NOT_FOUND_RECOMMENDATIONS_LIMIT, getNotFoundRecommendationText } from "./not-found-recommendations-config";
import { getPortalCategoryForType, isPortalCategoryEnabled } from "../../../features/category-access";
import "../../../styles/legacy/components/portal/post/PortalPostDetail.css";
import "../../../styles/legacy/components/portal/home/UpdatesSection.css";

const titles = { en: "Most Viewed Posts", mr: "सर्वाधिक पाहिलेल्या पोस्ट", hi: "सबसे ज़्यादा देखी गई पोस्ट" };

export function GlobalNotFoundPage() {
  const { data } = usePortalData();
  const { language } = usePortalLanguage();
  const lang = language as "en" | "mr" | "hi";
  const postLayoutRef = useRef<HTMLDivElement>(null);
  const recommendedPosts = useMemo(() => {
    const posts = [
      ...data.items.filter(item => item.type !== "video").map(item => ({ ...item, categorySlug: getPortalCategoryForType(item.type) })),
      ...data.videos.map(video => ({ ...video, categorySlug: "videos", date: video.date || video.published_at || "" })),
    ];
    return posts.filter(item => isPortalCategoryEnabled(item.categorySlug) && item.slug)
      .sort((a, b) => (Number(b.views_count) || 0) - (Number(a.views_count) || 0) || b.date.localeCompare(a.date))
      .slice(0, NOT_FOUND_RECOMMENDATIONS_LIMIT);
  }, [data.items, data.videos]);

  const hasRecommendations = recommendedPosts.length > 0;

  useLayoutEffect(() => {
    if (!hasRecommendations) return;
    const layout = postLayoutRef.current;
    const hero = layout?.querySelector<HTMLElement>(".portal-not-found");
    const panel = layout?.querySelector<HTMLElement>(".not-found-recommendations");
    const list = panel?.querySelector<HTMLElement>(".not-found-post-list");
    if (!hero || !panel || !list) return;
    const media = window.matchMedia("(min-width: 761px)");
    const sidebar = panel.parentElement;
    const page = layout?.closest<HTMLElement>(".portal-post-detail");
    const shell = page?.closest<HTMLElement>(".shivanya-shell-main");
    const footer = page?.nextElementSibling;
    const categories = page?.querySelector<HTMLElement>(".portal-post-category-grid");
    let subscribe: HTMLElement | null = null;
    const rows = Array.from(list.querySelectorAll<HTMLElement>(".not-found-post-link"));
    let active = true;
    const fit = () => {
      if (!active) return;
      list.style.visibility = "hidden";
      list.style.removeProperty("align-content");
      if (!media.matches) {
        panel.style.removeProperty("height");
        rows.forEach((row, index) => { row.hidden = index >= NOT_FOUND_RECOMMENDATIONS_LIMIT; });
        list.style.visibility = "visible";
        return;
      }
      const currentSubscribe = sidebar?.querySelector<HTMLElement>(".not-found-subscribe-panel") ?? null;
      if (currentSubscribe !== subscribe) {
        if (subscribe) observer.unobserve(subscribe);
        subscribe = currentSubscribe;
        if (subscribe) observer.observe(subscribe);
      }
      const gap = sidebar && subscribe ? (parseFloat(getComputedStyle(sidebar).rowGap) || 0) : 0;
      // Measure the viewport budget independently of the recommendation rows.
      const pageStyle = page ? getComputedStyle(page) : null;
      const categoryStyle = categories ? getComputedStyle(categories) : null;
      const categoryHeight = categories && categoryStyle?.display !== "none"
        ? categories.getBoundingClientRect().height + (parseFloat(categoryStyle?.marginTop || "0") || 0) + (parseFloat(categoryStyle?.marginBottom || "0") || 0)
        : 0;
      const padding = (parseFloat(pageStyle?.paddingTop || "0") || 0) + (parseFloat(pageStyle?.paddingBottom || "0") || 0);
      const available = shell ? shell.clientHeight - (footer?.getBoundingClientRect().height || 0) - categoryHeight - padding : hero.getBoundingClientRect().height;
      panel.style.height = `${Math.max(0, available - (subscribe?.getBoundingClientRect().height || 0) - gap)}px`;
      rows.forEach(row => { row.hidden = false; });
      list.style.alignContent = "start";
      const panelStyle = getComputedStyle(panel);
      const chrome = (parseFloat(panelStyle.paddingTop) || 0) + (parseFloat(panelStyle.paddingBottom) || 0) + (parseFloat(panelStyle.borderTopWidth) || 0) + (parseFloat(panelStyle.borderBottomWidth) || 0);
      const heading = panel.querySelector<HTMLElement>(".section-heading");
      const minimum = chrome + (heading?.getBoundingClientRect().height || 0) + (rows[0]?.getBoundingClientRect().height || 0) + 8;
      const height = Math.max(minimum, available - (subscribe?.getBoundingClientRect().height || 0) - gap);
      panel.style.height = `${Math.max(0, height)}px`;
      list.style.alignContent = "start";
      const bottom = panel.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(panel).paddingBottom) || 0) - (parseFloat(getComputedStyle(panel).borderBottomWidth) || 0);
      let full = false;
      for (const row of rows) {
        if (full || row.getBoundingClientRect().bottom > bottom - 1) {
          row.hidden = true;
          full = true;
        }
      }
      list.style.alignContent = rows.filter(row => !row.hidden).length >= 3 ? "stretch" : "start";
      list.style.visibility = "visible";
    };
    const observer = new ResizeObserver(fit);
    if (shell) observer.observe(shell);
    if (footer) observer.observe(footer);
    if (categories) observer.observe(categories);
    observer.observe(hero);
    const mutationObserver = new MutationObserver(fit);
    if (sidebar) mutationObserver.observe(sidebar, { childList: true });
    media.addEventListener("change", fit);
    fit();
    void document.fonts.ready.then(fit);
    return () => {
      active = false;
      observer.disconnect();
      list.style.visibility = "hidden";
      mutationObserver.disconnect();
      media.removeEventListener("change", fit);
      rows.forEach(row => { row.hidden = true; });
      list.style.removeProperty("align-content");
    };
  }, [hasRecommendations, recommendedPosts, language]);


  return (
    <>
      <main className="portal-post-detail">
        <div className="portal-post-detail-inner">
          <div ref={postLayoutRef} className={`content-layout ${hasRecommendations ? "has-sidebar not-found-fit-layout" : "no-sidebar"}`}>
            <div className="post-detail-main">
              <PortalContentNotFound categoryLabel="Home" categoryHref="/" />
              {!hasRecommendations && (
                <NewsletterSubscribeButton className="not-found-subscribe-panel" language={lang} />
              )}
            </div>
            {hasRecommendations && <aside className="right-column">
              <NewsletterSubscribeButton className="not-found-subscribe-panel" language={lang} />
              <section className="panelin not-found-recommendations">
                <div className="section-heading">
                  <h2>{titles[lang] || titles.en}</h2>
                  <span>{getNotFoundRecommendationText("popularPosts", language)}</span>
                </div>
                <div className="not-found-post-list" style={{ visibility: "hidden" }}>
                  {recommendedPosts.map((item, index) => (
                    <Link hidden className="not-found-post-link" href={`/${item.categorySlug}/${item.slug}`} key={`${item.categorySlug}-${item.id}`}>
                      <span className="not-found-post-rank">{index + 1}</span>
                      <span className="not-found-post-copy"><strong>{getLocalizedPostTitle(item, lang)}</strong></span>
                      <b aria-hidden="true">›</b>
                    </Link>
                  ))}
                </div>
              </section>
            </aside>}
          </div>
        </div>
        <div className="portal portal-post-category-grid"><CategoryGrid language={lang} /></div>
      </main>
      <PortalFooter />
    </>
  );
}
