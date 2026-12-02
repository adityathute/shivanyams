/*
 * File Location: shivanyams/src/components/portal/home/HomePage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 8d6b14ef073b428ace2be18bba4267e56e97e577
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Cleanup Pending. Home page composes ticker, categories, updates, useful links, sidebar category lists and videos. Reuses shivanya-ui icons and shared portal utilities; deeper data-flow, navigation consistency and legacy CSS migration remain to audit. Sidebar post rows use individual ToolIcon for Tools via shared CategoryBadge; section heading badges retained. Tools sidebar shows up to eight posts ordered by views then date, with localized total tool count; other category lists unchanged. Extended deadline badge expires using the revised India deadline; historical dates retained.
 */
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HeroSection } from "./HeroSection";
import { CategoryGrid, CategoryBadge, categoryConfig, getCategorySlugForType, getCategoryTitle, STATIC_PORTAL_CATEGORIES, type Language as CategoryLanguage } from "../category/CategoryGrid";
import { UpdatesSection } from "./UpdatesSection";
import { VideosSection } from "../../videos/VideosSection";
import type { Item, ItemType } from "../data/portal-data";
import { usePortalData, useRefreshPortalDataOnMount } from "../data/portal-data";
import { PortalFooter } from "../layout/footer/PortalFooter";
import { usePortalLanguage } from "../context/PortalLanguageContext";
import { useImportantLinks } from "../utils/useImportantLinks";
import { getBaseText } from "../../../i18n/dictionaries/base";
import { LinkIcon } from "shivanya-ui";
import { HOMEPAGE_USEFUL_LINKS_DISPLAY_LIMIT } from "../utils/important-links-config";
import { createPostSlug } from "../post/PortalPostDetail";
import { PortalSidebarSkeleton } from "../post/PortalSidebarSkeleton";
import { NewsletterSubscribeButton } from "../post/NewsletterSubscribeButton";
import { POST_DETAIL_SIDEBAR_CATEGORY_ORDER } from "../post/post-sidebar-config";
import { getSidebarTools, getSidebarToolCountLabel } from "../../tools/utilities";
import { isPortalCategoryEnabled } from "../../../features/category-access";
import { formatJobApplicationDeadline, getJobApplicationDeadline, getJobDeadlineStatus, hasActiveExtendedDeadline, getExtendedDeadlineLabel } from "../utils/job-deadline";
import "./../../../styles/legacy/components/portal/post/PortalPostDetail.css";

export function HomePage() {
  useRefreshPortalDataOnMount();
  const { language: selectedLanguage } = usePortalLanguage();
  const [active, setActive] = useState<ItemType | "all">("all");
  const [search, setSearch] = useState("");
  const { data } = usePortalData();
  const tickerItems = useMemo(() => data.items.filter((item) => isPortalCategoryEnabled(getCategorySlugForType(item.type))).slice(0, 20), [data.items]);
  const { links, getLinkTitle } = useImportantLinks();
  const enabledCategoryCount = STATIC_PORTAL_CATEGORIES.filter((category) => isPortalCategoryEnabled(category.slug)).length;
  const sidebarCategories = enabledCategoryCount > 0 && enabledCategoryCount <= 2;

  const sidebarCategorySections = useMemo(() => {
    const categoryTypes = {
      jobs: "job",
      schemes: "scheme",
      exams: "examination",
      results: "result",
      "admit-cards": "admit",
      guides: "guide",
      tools: "tool",
    } as const;

    return POST_DETAIL_SIDEBAR_CATEGORY_ORDER.jobs.map((slug) => {
      const type = categoryTypes[slug];
      const matchingPosts = data.items.filter((item) => item.type === type);
      const posts = slug === "tools"
        ? getSidebarTools(matchingPosts)
        : matchingPosts.sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 5);
      const categorySlug = slug;
      const categoryDefinition = STATIC_PORTAL_CATEGORIES.find(
        (item) => item.slug === categorySlug,
      );

      return {
        slug,
        title: categoryDefinition
          ? getCategoryTitle(categoryDefinition, selectedLanguage as CategoryLanguage)
          : slug,
        posts,
        totalPosts: matchingPosts.length,
      };
    }).filter((section) => section.posts.length > 0 && isPortalCategoryEnabled(section.slug));
  }, [data.items, selectedLanguage]);

  const t = (key: Parameters<typeof getBaseText>[0]) =>
    getBaseText(key, selectedLanguage);

  const homeLayoutRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layout = homeLayoutRef.current;
    if (!layout) return;
    const columns = Array.from(layout.children).filter((child): child is HTMLElement => child instanceof HTMLElement);
    const media = window.matchMedia("(min-width: 1101px)");
    const offsets = columns.map(() => 0);
    const heights = columns.map(() => 0);
    let scrollParent: HTMLElement | null = layout.parentElement;
    while (scrollParent && scrollParent !== document.body && !/(auto|scroll|hidden|overlay)/.test(getComputedStyle(scrollParent).overflowY)) {
      scrollParent = scrollParent.parentElement;
    }
    const scrollRoot = scrollParent && scrollParent !== document.body && scrollParent !== document.documentElement ? scrollParent : null;
    const scrollTarget = scrollRoot ?? window;
    const readScroll = () => scrollRoot ? scrollRoot.scrollTop : window.scrollY;
    let lastY = readScroll();
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = readScroll();
      const delta = y - lastY;
      lastY = y;
      const rect = layout.getBoundingClientRect();
      const viewport = scrollRoot ? scrollRoot.clientHeight : document.documentElement.clientHeight;
      const viewportTop = scrollRoot ? scrollRoot.getBoundingClientRect().top + scrollRoot.clientTop : 0;
      columns.forEach((column, index) => {
        if (!media.matches) {
          offsets[index] = 0;
          column.style.removeProperty("--home-column-offset");
          column.removeAttribute("data-home-native-sticky");
          column.style.removeProperty("--home-native-sticky-top");
          return;
        }
        const pagination = column.querySelector<HTMLElement>(".updates-admin-pagination");
        const height = Math.max(column.offsetHeight, column.scrollHeight, pagination ? Math.ceil(pagination.getBoundingClientRect().bottom - column.getBoundingClientRect().top) : 0);
        const changed = heights[index] !== height;
        heights[index] = height;
        const top = viewportTop + 16 - rect.top;
        const bottom = viewportTop + viewport - 16 - height - rect.top;
        if (index === 0) {
          offsets[index] = 0;
          column.style.removeProperty("--home-column-offset");
          column.setAttribute("data-home-native-sticky", "true");
          column.style.setProperty("--home-native-sticky-top", `${Math.min(16, viewport - 16 - height)}px`);
          return;
        }
        column.removeAttribute("data-home-native-sticky");
        column.style.removeProperty("--home-native-sticky-top");
        let offset = offsets[index];
        if (index === 0 && changed) offset = delta > 0 ? Math.max(0, bottom) : 0;
        else if (delta === 0) offset = offsets[index];
        else if (height <= viewport - 32) offset = top;
        else if (changed) offset = Math.min(offset, top);
        else if (delta > 0) offset = Math.max(offset, bottom);
        else if (delta < 0) offset = Math.min(offset, top);
        offset = Math.max(0, Math.min(Math.max(layout.scrollHeight, rect.height) - height, offset));
        offsets[index] = offset;
        column.style.setProperty("--home-column-offset", `${offset}px`);
      });
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(layout);
    if (scrollRoot) observer.observe(scrollRoot);
    columns.forEach(column => observer.observe(column));
    scrollTarget.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    media.addEventListener("change", schedule);
    update();
    return () => {
      observer.disconnect();
      scrollTarget.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      media.removeEventListener("change", schedule);
      if (frame) window.cancelAnimationFrame(frame);
      columns.forEach(column => {
        column.style.removeProperty("--home-column-offset");
        column.removeAttribute("data-home-native-sticky");
          column.style.removeProperty("--home-native-sticky-top");
      });
    };
  }, []);
  const tickerTrackRef = useRef<HTMLDivElement>(null);
  const [tickerCanScroll, setTickerCanScroll] = useState(false);
  const [tickerPaused, setTickerPaused] = useState(false);
  const [tickerPages, setTickerPages] = useState<number[][]>([]);
  const [tickerPage, setTickerPage] = useState(0);
  const [tickerWidths, setTickerWidths] = useState<number[]>([]);
  const [tickerMeasured, setTickerMeasured] = useState<{ items: typeof tickerItems; language: typeof selectedLanguage } | null>(null);
  const tickerReady = tickerMeasured?.items === tickerItems && tickerMeasured?.language === selectedLanguage && tickerPages.length > 0;

  const advanceTicker = useCallback(() => {
    setTickerPage(current => (current + 1) % Math.max(1, tickerPages.length));
  }, [tickerPages.length]);

  useEffect(() => {
    const track = tickerTrackRef.current;
    if (!track) return;
    let active = true;
    const measure = () => {
      if (!active) return;
      track.style.setProperty("--ticker-available-width", `${track.clientWidth}px`);
      const available = track.clientWidth;
      if (!available) return;
      const items = Array.from(track.querySelectorAll<HTMLAnchorElement>("a.ticker-item"));
      const minimumPosts = available >= 650 ? 3 : 2;
      const maxPosts = Math.max(minimumPosts, Math.min(6, Math.floor(available / 160)));
      const maxItemWidth = Math.floor(available / minimumPosts);
      const natural = items.map(item => {
        const title = item.querySelector<HTMLElement>(".ticker-title-text");
        const style = getComputedStyle(item);
        const content = item.querySelector<HTMLElement>(".ticker-title-content");
        const icon = item.querySelector<HTMLElement>(".ticker-dot");
        const overhead = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0) + (parseFloat(style.borderLeftWidth) || 0) + (parseFloat(style.borderRightWidth) || 0) + (icon?.offsetWidth || 16) + (content ? parseFloat(getComputedStyle(content).columnGap) || 0 : 0);
        const range = document.createRange();
        if (title) range.selectNodeContents(title);
        return Math.ceil((title ? range.getBoundingClientRect().width : 0) + overhead + 2);
      });
      const widths = natural.map(width => Math.min(maxItemWidth, Math.max(1, width)));
      const pages: number[][] = [];
      let group: number[] = [];
      let used = 0;
      for (let i = 0; i < widths.length; i++) {
        if (group.length && (used + widths[i] > available || group.length >= maxPosts)) {
          pages.push(group);
          group = [];
          used = 0;
        }
        group.push(i);
        used += widths[i];
      }
      if (group.length) pages.push(group);
      if (pages.length > 1 && pages[pages.length - 1].length < minimumPosts && items.length >= minimumPosts) {
        const last = pages[pages.length - 1];
        const first = pages[0];
        for (const index of first) {
          if (last.length >= minimumPosts) break;
          if (!last.includes(index)) last.push(index);
        }
      }
      setTickerWidths(previous => JSON.stringify(previous) === JSON.stringify(widths) ? previous : widths);
      setTickerPages(previous => JSON.stringify(previous) === JSON.stringify(pages) ? previous : pages);
      setTickerPage(current => Math.min(current, Math.max(0, pages.length - 1)));
      setTickerCanScroll(pages.length > 1);
      setTickerMeasured({ items: tickerItems, language: selectedLanguage });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    void document.fonts.ready.then(measure);
    return () => { active = false; observer.disconnect(); };
  }, [tickerItems, selectedLanguage]);

  useEffect(() => {
    if (!tickerReady || !tickerCanScroll || tickerPaused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = window.setInterval(() => {
      const track = tickerTrackRef.current;
      if (track && !document.hidden && !track.matches(":hover") && !track.contains(document.activeElement)) advanceTicker();
    }, 10000);
    return () => window.clearInterval(interval);
  }, [tickerReady, tickerCanScroll, tickerPaused, tickerPages, advanceTicker]);

  const getPostTitle = (item: Item): string => {
    const titles: Record<string, string | undefined> = {
      en: item.title_en,
      mr: item.title_mr,
      hi: item.title_hi,
    };

    return (
      titles[selectedLanguage]?.trim() ||
      item.title_en?.trim() ||
      item.title_mr?.trim() ||
      item.title_hi?.trim() ||
      ""
    );
  };

  const handleNextTicker = () => {
    const track = tickerTrackRef.current;
    if (track) advanceTicker();
  };

  return (
    <div className="portal">
      <div className="ticker" aria-label="Latest updates">
        <span className="ticker-label">
          <span className="ticker-label-icon">⚑</span>
          Latest Updates
        </span>

        <div className="ticker-track" ref={tickerTrackRef} onPointerDown={() => setTickerPaused(true)} onPointerUp={() => setTickerPaused(false)} onPointerCancel={() => setTickerPaused(false)} onPointerLeave={() => setTickerPaused(false)}>
          <div className="ticker-slides">
            {tickerItems.length > 0 ? tickerItems.map((item, index) => {
                const categorySlug = getCategorySlugForType(item.type);
                const categoryIcon = categoryConfig[categorySlug]?.icon;

                return (
                  <a
                    key={item.id}
                    href={
                      item.type === "job"
                        ? `/jobs/${item.slug || createPostSlug(item.title)}`
                        : item.type === "scheme"
                          ? `/schemes/${item.slug || createPostSlug(item.title)}`
                          : item.type === "result"
                            ? `/results/${item.slug || createPostSlug(item.title)}`
                            : item.type === "admit"
                              ? `/admit-cards/${item.slug || createPostSlug(item.title)}`
                              : item.type === "video"
                                ? `/videos/${item.slug || createPostSlug(item.title)}`
                                : item.type === "guide"
                                  ? `/guides/${item.slug || createPostSlug(item.title)}`
                                  : `/exams/${item.slug || createPostSlug(item.title)}`
                    }
                    className="ticker-item"
                    title={getPostTitle(item)}
                    style={tickerWidths[index] !== undefined ? { flexBasis: `${tickerWidths[index]}px` } : undefined}
                    data-ticker-hidden={(!tickerReady || !tickerPages[tickerPage]?.includes(index)) ? "true" : undefined}
                    tabIndex={(!tickerReady || !tickerPages[tickerPage]?.includes(index)) ? -1 : undefined}
                    aria-hidden={(!tickerReady || !tickerPages[tickerPage]?.includes(index)) ? true : undefined}
                  >
                    <span className="ticker-item-title">
                      <span className="ticker-title-content">
                        <span className="ticker-dot" aria-hidden="true">
                          {categoryIcon}
                        </span>
                        <span className="ticker-title-text">{getPostTitle(item)}</span>
                      </span>
                    </span>
                  </a>
                );
            }
            ) : !data.loading ? (
              <span className="ticker-empty-state">No updates available</span>
            ) : null}
            {(data.loading && !tickerItems.length || tickerItems.length > 0 && !tickerReady) ? (
              Array.from({ length: 3 }, (_, index) => (
                <span
                  key={`ticker-skeleton-${index}`}
                  className="ticker-item ticker-skeleton"
                  aria-hidden="true"
                >
                  <span className="ticker-skeleton-icon" />
                  <span className="ticker-skeleton-title" />
                </span>
              ))
            ) : null}
          </div>
        </div>

        <button
          className="ticker-arrow"
          type="button"
          aria-label="Show next update"
          onClick={handleNextTicker}
          disabled={!tickerReady || !tickerCanScroll}
        >
          ›
        </button>
      </div>

      <main>
        <HeroSection />

        {sidebarCategories ? (
          <div className="home-category-top">
            <CategoryGrid language={selectedLanguage} />
          </div>
        ) : enabledCategoryCount > 0 ? (
          <CategoryGrid language={selectedLanguage} />
        ) : null}

        <div className="content-layout" ref={homeLayoutRef}>
          <div className="home-updates-stretch panelin">
            <UpdatesSection
              type={active}
              language={selectedLanguage}
              query={search}
              onQueryChange={setSearch}
              onTypeChange={setActive}
              showDateAndNewBadge={false}
              homePagination
              limit={null}
            />
          </div>

          <aside className="right-column">
            {data.loading && data.items.length === 0 ? <PortalSidebarSkeleton /> : <>
            {sidebarCategories && (
              <div className={`home-category-sidebar home-category-count-${enabledCategoryCount}`}>
                <CategoryGrid language={selectedLanguage} />
              </div>
            )}
            <NewsletterSubscribeButton language={selectedLanguage} />

            {links.slice(0, HOMEPAGE_USEFUL_LINKS_DISPLAY_LIMIT).length > 0 ? (
              <section className="panelin important-panel">
                <div className="section-heading">
                  <h2>{t("usefulLinks")}</h2>
                  <span>{t("usefulLinks")}</span>
                </div>

                {links.slice(0, HOMEPAGE_USEFUL_LINKS_DISPLAY_LIMIT).map((link) => (
                  <a
                    className="important-link"
                    href={link.url}
                    key={link.id}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <LinkIcon size={16} />
                    {getLinkTitle(link, selectedLanguage)}
                    <b>›</b>
                  </a>
                ))}
              </section>
            ) : null}

            {sidebarCategorySections.map((section) => (
              <section className={`panelin post-sidebar-category post-sidebar-category-${section.slug}`} key={section.slug}>
                <div className="post-sidebar-category-heading">
                  <CategoryBadge category={section.slug} label={section.title} />
                  <span className="post-sidebar-category-count">
                    {section.slug === "tools" ? getSidebarToolCountLabel(section.totalPosts, selectedLanguage) : `${section.totalPosts} ${selectedLanguage === "mr" ? "जागा" : selectedLanguage === "hi" ? "पोस्ट" : "Posts"}`}
                  </span>
                </div>
                <div className="post-sidebar-category-list">
                  {section.posts.map((item) => (
                    <a
                      className="post-sidebar-category-link"
                      href={`/${section.slug}/${item.slug || createPostSlug(item.title)}`}
                      key={item.id}
                    >
                      <CategoryBadge category={section.slug} label="" toolKey={item.tool_details?.tool_key ?? null} />
                      <span>{getPostTitle(item)}</span>
                      {item.type === "job" && getJobApplicationDeadline(item) ? (
                        <span className="post-sidebar-deadline-group">
                            {hasActiveExtendedDeadline(item) && (
                              <span className="post-sidebar-deadline-extended">{getExtendedDeadlineLabel(selectedLanguage)}</span>
                            )}
                            <time className={`post-sidebar-job-deadline deadline-${getJobDeadlineStatus(getJobApplicationDeadline(item))}`}>
                          {formatJobApplicationDeadline(getJobApplicationDeadline(item))}
                        </time>
                          </span>
                      ) : null}
                    </a>
                  ))}
                </div>
              </section>
            ))}
            </>}
          </aside>
        </div>

        {isPortalCategoryEnabled("videos") ? <VideosSection /> : null}
      </main>

      <PortalFooter />
    </div>
  );
}
