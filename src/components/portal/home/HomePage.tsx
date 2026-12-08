/*
 * File Location: shivanyams/src/components/portal/home/HomePage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: fd52046956c4e856ad2614c68d86dcbe9e0c2625
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Cleanup Pending. Ticker allocates each page's measured width to truncated titles first, retains the ticker and disabled arrow for empty or single-page states, and retains existing UI components. Browser/build verification pending. Home page composes ticker, categories, updates, useful links, sidebar category lists and videos. Reuses shivanya-ui icons and shared portal utilities; deeper data-flow, navigation consistency and legacy CSS migration remain to audit. Sidebar post rows use individual ToolIcon for Tools via shared CategoryBadge; section heading badges retained. Tools sidebar shows up to eight posts ordered by views then date, with localized total tool count; other category lists unchanged. Extended deadline badge expires using the revised India deadline; historical dates retained. Reuses the existing homepage layout observer to set a desktop minimum-height floor based on the sidebar, capped at 500px; no extra observers, components or API requests. Browser/build verification pending. React optimization C: isolate ticker state, measurements and autoplay in memoized module-level component; preserve markup, title fallback, responsive limits and observers. Avoid repeated measured-state updates and import slugify directly. Local verification pending.
 */
"use client";

import { getPortalText } from "../../../i18n/dictionaries/portal-dictionary";
import { withOutboundUtm } from "../utils/outbound-utm";

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
import Link from "next/link";
import { LinkIcon, ArrowRightIcon } from "shivanya-ui";
import { HOMEPAGE_USEFUL_LINKS_DISPLAY_LIMIT } from "../utils/important-links-config";
import { slugify as createPostSlug } from "../../../lib/slugify";
import { PortalSidebarSkeleton } from "../post/PortalSidebarSkeleton";
import { NewsletterSubscribeButton } from "../post/NewsletterSubscribeButton";
import { POST_DETAIL_SIDEBAR_CATEGORY_ORDER } from "../post/post-sidebar-config";
import { getSidebarTools, getSidebarToolCountLabel } from "../../tools/utilities";
import { isPortalCategoryEnabled } from "../../../features/category-access";
import { formatJobApplicationDeadline, getJobApplicationDeadline, getJobDeadlineStatus, hasActiveExtendedDeadline, getExtendedDeadlineLabel } from "../utils/job-deadline";
import "./../../../styles/legacy/components/portal/post/PortalPostDetail.css";

function layoutTicker(natural: number[], available: number, limit: number) {
  const minimumPosts = Math.min(limit, natural.length, available < 300 ? 1 : available >= 650 ? 3 : 2);
  if (!minimumPosts || available <= 0) return { pages: [], widths: [] };
  const maxPosts = Math.max(minimumPosts, Math.min(limit, Math.floor(available / 160)));
  const cap = Math.max(1, Math.floor(available / minimumPosts));
  const preferred = natural.map(width => Math.min(cap, Math.max(1, width)));
  const pages: number[][] = [];
  let group: number[] = [];
  let used = 0;
  for (let i = 0; i < preferred.length; i++) {
    if (group.length && (used + preferred[i] > available || group.length >= maxPosts)) {
      pages.push(group);
      group = [];
      used = 0;
    }
    group.push(i);
    used += preferred[i];
  }
  if (group.length) pages.push(group);
  const widths = pages.map(page => {
    const cells = page.map(index => preferred[index]);
    let remaining = available - cells.reduce((sum, width) => sum + width, 0);
    const deficits = page.map((index, i) => Math.max(0, natural[index] - cells[i]));
    let totalDeficit = deficits.reduce((sum, width) => sum + width, 0);
    // Satisfy truncated titles before stretching cells that already fit.
    for (let i = 0; i < cells.length && remaining > 0 && totalDeficit > 0; i++) {
      const extra = Math.min(deficits[i], Math.floor(remaining * deficits[i] / totalDeficit));
      cells[i] += extra;
      remaining -= extra;
      totalDeficit -= deficits[i];
    }
    const share = Math.floor(remaining / cells.length);
    return cells.map((width, i) => width + share + (i < remaining % cells.length ? 1 : 0));
  });
  return { pages, widths };
}

function getHomePostTitle(item: Item, selectedLanguage: CategoryLanguage): string {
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
}

const HomeUpdatesTicker = memo(function HomeUpdatesTicker({
  tickerItems, selectedLanguage, loading,
}: {
  tickerItems: readonly Item[];
  selectedLanguage: CategoryLanguage;
  loading: boolean;
}) {
  const tickerTrackRef = useRef<HTMLDivElement>(null);
  const [tickerCanScroll, setTickerCanScroll] = useState(false);
  const [tickerPaused, setTickerPaused] = useState(false);
  const [tickerPages, setTickerPages] = useState<number[][]>([]);
  const [tickerPage, setTickerPage] = useState(0);
  const [tickerWidths, setTickerWidths] = useState<number[][]>([]);
  const [tickerMeasured, setTickerMeasured] = useState<{ items: readonly Item[]; language: CategoryLanguage } | null>(null);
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
      const available = track.clientWidth;
      if (!available) return;
      const items = Array.from(track.querySelectorAll<HTMLAnchorElement>("a.ticker-item"));
      const limit = window.matchMedia("(max-width: 760px)").matches ? 2 : window.matchMedia("(max-width: 1100px)").matches ? 4 : 6;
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
      track.style.setProperty("--ticker-available-width", `${available}px`);
      const { pages, widths } = layoutTicker(natural, available, limit);
      setTickerWidths(previous => JSON.stringify(previous) === JSON.stringify(widths) ? previous : widths);
      setTickerPages(previous => JSON.stringify(previous) === JSON.stringify(pages) ? previous : pages);
      setTickerPage(current => Math.min(current, Math.max(0, pages.length - 1)));
      setTickerCanScroll(pages.length > 1);
      setTickerMeasured(previous => previous?.items === tickerItems && previous.language === selectedLanguage ? previous : { items: tickerItems, language: selectedLanguage });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    window.addEventListener("resize", measure);
    void document.fonts.ready.then(measure);
    return () => { active = false; observer.disconnect(); window.removeEventListener("resize", measure); };
  }, [tickerItems, selectedLanguage]);

  useEffect(() => {
    if (!tickerReady || !tickerCanScroll || tickerPaused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = window.setInterval(() => {
      const track = tickerTrackRef.current;
      if (track && !document.hidden && !track.matches(":hover") && !track.contains(document.activeElement)) advanceTicker();
    }, 10000);
    return () => window.clearInterval(interval);
  }, [tickerReady, tickerCanScroll, tickerPaused, tickerPages, advanceTicker]);

  const handleNextTicker = () => {
    const track = tickerTrackRef.current;
    if (track) advanceTicker();
  };

  return (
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
            const pagePosition = tickerPages[tickerPage]?.indexOf(index) ?? -1;
            const width = tickerWidths[tickerPage]?.[pagePosition];

            return (
              <a
                key={item.id}
                href={`/${categorySlug}/${item.slug || createPostSlug(item.title)}`}
                className="ticker-item"
                title={getHomePostTitle(item, selectedLanguage)}
                style={width !== undefined ? { flexBasis: `${width}px` } : undefined}
                data-ticker-hidden={(!tickerReady || !tickerPages[tickerPage]?.includes(index)) ? "true" : undefined}
                tabIndex={(!tickerReady || !tickerPages[tickerPage]?.includes(index)) ? -1 : undefined}
                aria-hidden={(!tickerReady || !tickerPages[tickerPage]?.includes(index)) ? true : undefined}
              >
                <span className="ticker-item-title">
                  <span className="ticker-title-content">
                    <span className="ticker-dot" aria-hidden="true">
                      {categoryIcon}
                    </span>
                    <span className="ticker-title-text">{getHomePostTitle(item, selectedLanguage)}</span>
                  </span>
                </span>
              </a>
            );
        }
        ) : !loading ? (
          <span className="ticker-empty-state">No updates available</span>
        ) : null}
        {(loading && !tickerItems.length || tickerItems.length > 0 && !tickerReady) ? (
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
  );
});

export function HomePage() {
  useRefreshPortalDataOnMount();
  const { language: selectedLanguage } = usePortalLanguage();
  const [active, setActive] = useState<ItemType | "all">("all");
  const [search, setSearch] = useState("");
  const { data } = usePortalData();
  const tickerItems = useMemo(() => data.items.filter((item) => isPortalCategoryEnabled(getCategorySlugForType(item.type))).slice(0, 20), [data.items]);
  const { links, getLinkTitle } = useImportantLinks(true);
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
  useLayoutEffect(() => {
    const layout = homeLayoutRef.current;
    if (!layout) return;
    const columns = Array.from(layout.children).filter((child): child is HTMLElement => child instanceof HTMLElement);
    const media = window.matchMedia("(min-width: 1101px)");
    const offsets = columns.map(() => 0);
    const heights = columns.map(() => 0);
    const updatesColumn = columns.find(column => column.classList.contains("home-updates-stretch"));
    const sidebar = columns.find(column => column.classList.contains("right-column"));
    let updatesMinimumHeight = 0;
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
      // Stretch short feeds to the independent sidebar height, without capping long feeds.
      const nextMinimumHeight = media.matches && sidebar ? Math.min(500, sidebar.offsetHeight) : 0;
      if (updatesColumn && nextMinimumHeight !== updatesMinimumHeight) {
        updatesMinimumHeight = nextMinimumHeight;
        if (nextMinimumHeight > 0) updatesColumn.style.setProperty("--home-updates-min-height", `${nextMinimumHeight}px`);
        else updatesColumn.style.removeProperty("--home-updates-min-height");
      }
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
      updatesColumn?.style.removeProperty("--home-updates-min-height");
      columns.forEach(column => {
        column.style.removeProperty("--home-column-offset");
        column.removeAttribute("data-home-native-sticky");
          column.style.removeProperty("--home-native-sticky-top");
      });
    };
  }, []);
  return (
    <div className="portal">
      <HomeUpdatesTicker tickerItems={tickerItems} selectedLanguage={selectedLanguage} loading={data.loading} />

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
                  <Link className="updates-view-all" href="/useful-links">{getPortalText("viewAll", selectedLanguage)}<ArrowRightIcon size={15} /></Link>
                </div>

                {links.slice(0, HOMEPAGE_USEFUL_LINKS_DISPLAY_LIMIT).map((link) => (
                  <a
                    className="important-link"
                    href={withOutboundUtm(link.url, "homepage_sidebar")}
                     data-useful-link-id={link.id}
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
                  <Link className="post-sidebar-category-count" href={`/${section.slug}`}>
                    {section.slug === "tools" ? getSidebarToolCountLabel(section.totalPosts, selectedLanguage) : `${section.totalPosts} ${selectedLanguage === "mr" ? "जागा" : selectedLanguage === "hi" ? "पोस्ट" : "Posts"}`}
                  </Link>
                </div>
                <div className="post-sidebar-category-list">
                  {section.posts.map((item) => (
                    <a
                      className="post-sidebar-category-link"
                      href={`/${section.slug}/${item.slug || createPostSlug(item.title)}`}
                      key={item.id}
                    >
                      <CategoryBadge category={section.slug} label="" toolKey={item.tool_details?.tool_key ?? null} />
                      <span>{getHomePostTitle(item, selectedLanguage)}</span>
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
