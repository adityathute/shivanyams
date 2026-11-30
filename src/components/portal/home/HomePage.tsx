/*
 * File Location: shivanyams/src/components/portal/home/HomePage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: a3e802f7ba90b45a1d57fd180d9672e768de93fd
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Cleanup Pending. Home page composes ticker, categories, updates, useful links, sidebar category lists and videos. Reuses shivanya-ui icons and shared portal utilities; deeper data-flow, navigation consistency and legacy CSS migration remain to audit.
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HeroSection } from "./HeroSection";
import { CategoryGrid, CategoryBadge, categoryConfig, getCategorySlugForType, getCategoryTitle, STATIC_PORTAL_CATEGORIES, type Language as CategoryLanguage } from "../category/CategoryGrid";
import { UpdatesSection } from "./UpdatesSection";
import { VideosSection } from "../../videos/VideosSection";
import type { Item, ItemType } from "../data/portal-data";
import { usePortalData, useRefreshPortalDataOnMount } from "../data/portal-data";
import { PortalFooter } from "../layout/footer/PortalFooter";
import { MailIcon } from "shivanya-ui";
import { usePortalLanguage } from "../context/PortalLanguageContext";
import { useImportantLinks } from "../utils/useImportantLinks";
import { getBaseText } from "../../../i18n/dictionaries/base";
import { LinkIcon } from "shivanya-ui";
import { HOMEPAGE_USEFUL_LINKS_DISPLAY_LIMIT } from "../utils/important-links-config";
import { createPostSlug } from "../post/PortalPostDetail";
import { NewsletterSubscribeButton } from "../post/NewsletterSubscribeButton";
import { POST_DETAIL_SIDEBAR_CATEGORY_ORDER } from "../post/post-sidebar-config";
import { isPortalCategoryEnabled } from "../../../features/category-access";
import { formatJobApplicationDeadline, getJobApplicationDeadline, getJobDeadlineStatus } from "../utils/job-deadline";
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
      const posts = data.items
        .filter((item) => item.type === type)
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
        .slice(0, 5);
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
        totalPosts: data.items.filter((item) => item.type === type).length,
      };
    }).filter((section) => section.posts.length > 0 && isPortalCategoryEnabled(section.slug));
  }, [data.items, selectedLanguage]);

  const t = (key: Parameters<typeof getBaseText>[0]) =>
    getBaseText(key, selectedLanguage);

  const [tickerIndex, setTickerIndex] = useState(0);
  const homeLayoutRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layout = homeLayoutRef.current;
    if (!layout) return;
    const media = window.matchMedia("(min-width: 1101px)");
    const panel = layout.querySelector<HTMLElement>(".updates-panel-home");
    const outer = layout.querySelector<HTMLElement>(".home-updates-stretch");
    const sidebar = layout.querySelector<HTMLElement>(".right-column");
    if (!panel || !outer || !sidebar) return;
    const offsets = [0, 0];
    let lastY = window.scrollY;
    let previousFull = panel.classList.contains('updates-panel-home-full');
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;
      if (!media.matches) {
        offsets.fill(0);
        layout.style.removeProperty("--home-left-sticky-top");
        layout.style.removeProperty("--home-right-sticky-top");
        return;
      }
      const full = panel.classList.contains('updates-panel-home-full');
      const pageShapeChanged = full !== previousFull;
      previousFull = full;
      if (pageShapeChanged) offsets[0] = 0;
      const rect = layout.getBoundingClientRect();
      const viewport = document.documentElement.clientHeight;
      const px = (v: string) => parseFloat(v) || 0;
      const style = getComputedStyle(panel);
      const list = panel.querySelector<HTMLElement>(".update-list");
      const listHeight = list ? Array.from(list.children).reduce((sum, row) => sum + row.getBoundingClientRect().height, 0) : 0;
      const naturalHeight = Array.from(panel.children).reduce((sum, child) => {
        if (child === list) {
          const s = getComputedStyle(child);
          return sum + listHeight + px(s.paddingTop) + px(s.paddingBottom) + px(s.borderTopWidth) + px(s.borderBottomWidth);
        }
        return sum + child.getBoundingClientRect().height;
      }, px(style.paddingTop) + px(style.paddingBottom) + px(style.borderTopWidth) + px(style.borderBottomWidth));
      const heights = [naturalHeight, sidebar.getBoundingClientRect().height];
      heights.forEach((height, index) => {
        const maxOffset = Math.max(0, Math.max(naturalHeight, heights[1]) - height);
        const topLimit = 16 - rect.top;
        const bottomLimit = viewport - 16 - height - rect.top;
        let offset = offsets[index];
        if (index === 0 && (!full || pageShapeChanged)) {
          offset = 0;
        } else if (height <= viewport - 32) {
          offset = topLimit;
        } else if (delta > 0) {
          offset = Math.max(offset, bottomLimit);
        } else if (delta < 0) {
          offset = Math.min(offset, topLimit);
        }
        offset = Math.max(0, Math.min(maxOffset, offset));
        offsets[index] = offset;
        layout.style.setProperty(index === 0 ? "--home-left-sticky-top" : "--home-right-sticky-top", `${offset}px`);
      });
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(layout);
    observer.observe(panel);
    observer.observe(sidebar);
    const mutation = new MutationObserver(schedule);
    mutation.observe(panel, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    return () => {
      observer.disconnect();
      mutation.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);
  const tickerTrackRef = useRef<HTMLDivElement>(null);
  const [tickerLayout, setTickerLayout] = useState<{ widths: number[]; offsets: number[] }>({ widths: [], offsets: [0] });

  useEffect(() => {
    const track = tickerTrackRef.current;
    if (!track) return;

    let active = true;
    const measure = () => {
      if (!active || !track.clientWidth) return;
      const available = track.clientWidth;
      const desktop = window.matchMedia("(min-width: 1101px)").matches;
      const maxWidth = Math.floor(available / (desktop ? 3 : 2));
      const items = Array.from(track.querySelectorAll<HTMLAnchorElement>("a.ticker-item"));
      const natural = items.map((item) => {
        const title = item.querySelector<HTMLElement>(".ticker-title-text");
        const icon = item.querySelector<HTMLElement>(".ticker-dot");
        const content = item.querySelector<HTMLElement>(".ticker-title-content");
        const style = getComputedStyle(item);
        const overhead = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
          + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth)
          + (icon?.offsetWidth ?? 0) + (content ? parseFloat(getComputedStyle(content).columnGap) || 0 : 0);
        return Math.ceil((title?.scrollWidth ?? 0) + overhead);
      });
      const capped = natural.map((width) => Math.min(maxWidth, width));
      const widths: number[] = [];
      const offsets: number[] = [];
      let offset = 0;
      for (let i = 0; i < natural.length;) {
        let used = 0;
        let end = i;
        while (end < natural.length && used + capped[end] <= available) {
          used += capped[end++];
        }
        if (end === i) end++;
        offsets.push(offset);
        const group = capped.slice(i, end);
        let remaining = Math.max(0, available - used);
        while (remaining > 0) {
          const truncated = group.map((width, j) => width < natural[i + j] ? j : -1).filter((j) => j >= 0);
          if (!truncated.length) break;
          const share = Math.max(1, Math.floor(remaining / truncated.length));
          for (const j of truncated) {
            const extra = Math.min(share, remaining, natural[i + j] - group[j]);
            group[j] += extra;
            remaining -= extra;
          }
        }
        // Fill any space left after every title fits without truncation.
        group[group.length - 1] += remaining;
        for (const width of group) {
          widths.push(width);
          offset += width;
        }
        i = end;
      }
      setTickerLayout({ widths, offsets: offsets.length ? offsets : [0] });
      setTickerIndex(0);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(track);
    window.addEventListener("resize", measure);
    measure();
    void document.fonts.ready.then(measure);
    return () => {
      active = false;
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [tickerItems, selectedLanguage]);

  const tickerPageCount = tickerLayout.offsets.length;

  useEffect(() => {
    if (tickerPageCount <= 1) return;
    const interval = window.setInterval(() => {
      setTickerIndex((current) => (current + 1) % tickerPageCount);
    }, 10000);
    return () => window.clearInterval(interval);
  }, [tickerPageCount]);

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
    setTickerIndex((prev) => (prev + 1) % tickerPageCount);
  };

  return (
    <div className="portal">
      <div className="ticker" aria-label="Latest updates">
        <span className="ticker-label">
          <span className="ticker-label-icon">⚑</span>
          Latest Updates
        </span>

        <div className="ticker-track" ref={tickerTrackRef} aria-live="polite">
          <div
            className="ticker-slides"
            style={{
              transform: `translateX(-${tickerLayout.offsets[tickerIndex] ?? 0}px)`,
            } as React.CSSProperties}
          >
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
                    style={tickerLayout.widths[index] !== undefined ? { flex: `0 0 ${tickerLayout.widths[index]}px`, boxSizing: "border-box" } : undefined}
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
            ) : data.loading ? (
              Array.from({ length: 8 }, (_, index) => (
                <span
                  key={`ticker-skeleton-${index}`}
                  className="ticker-item ticker-skeleton"
                  aria-hidden="true"
                >
                  <span className="ticker-skeleton-icon" />
                  <span className="ticker-skeleton-title" />
                </span>
              ))
            ) : (
              <span className="ticker-empty-state">No updates available</span>
            )}
          </div>
        </div>

        <button
          className="ticker-arrow"
          type="button"
          aria-label="Show next update"
          onClick={handleNextTicker}
          disabled={tickerPageCount <= 1}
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
            {sidebarCategories && (
              <div className={`home-category-sidebar home-category-count-${enabledCategoryCount}`}>
                <CategoryGrid language={selectedLanguage} />
              </div>
            )}
            <section className="subscribe-panel">
              <div className="subscribe-icon">
                <MailIcon />
              </div>

              <NewsletterSubscribeButton language={selectedLanguage} />
            </section>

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
                    {section.totalPosts} {selectedLanguage === "mr" ? "जागा" : selectedLanguage === "hi" ? "पोस्ट" : "Posts"}
                  </span>
                </div>
                <div className="post-sidebar-category-list">
                  {section.posts.map((item) => (
                    <a
                      className="post-sidebar-category-link"
                      href={`/${section.slug}/${item.slug || createPostSlug(item.title)}`}
                      key={item.id}
                    >
                      <CategoryBadge category={section.slug} label="" />
                      <span>{getPostTitle(item)}</span>
                      {item.type === "job" && getJobApplicationDeadline(item) ? (
                        <time className={`post-sidebar-job-deadline deadline-${getJobDeadlineStatus(getJobApplicationDeadline(item))}`}>
                          {formatJobApplicationDeadline(getJobApplicationDeadline(item))}
                        </time>
                      ) : null}
                    </a>
                  ))}
                </div>
              </section>
            ))}
          </aside>
        </div>

        {isPortalCategoryEnabled("videos") ? <VideosSection /> : null}
      </main>

      <PortalFooter />
    </div>
  );
}
