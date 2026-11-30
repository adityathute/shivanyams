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

import { useEffect, useMemo, useState } from "react";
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
  const [visibleTickerCount, setVisibleTickerCount] = useState(6);

  useEffect(() => {
    const tabletQuery = window.matchMedia("(min-width: 761px) and (max-width: 1100px)");
    const ultraWideQuery = window.matchMedia("(min-width: 1920px)");
    const updateVisibleCount = () => {
      setVisibleTickerCount(tabletQuery.matches ? 4 : 6);
      setTickerIndex(0);
    };

    updateVisibleCount();
    tabletQuery.addEventListener("change", updateVisibleCount);
    ultraWideQuery.addEventListener("change", updateVisibleCount);
    return () => {
      tabletQuery.removeEventListener("change", updateVisibleCount);
      ultraWideQuery.removeEventListener("change", updateVisibleCount);
    };
  }, []);

  useEffect(() => {
    if (tickerItems.length <= visibleTickerCount) {
      setTickerIndex(0);
      return;
    }

    const interval = window.setInterval(() => {
      setTickerIndex((current) => {
        const lastIndex = tickerItems.length - visibleTickerCount;
        return current >= lastIndex ? 0 : current + 1;
      });
    }, 10000);

    return () => window.clearInterval(interval);
  }, [tickerItems.length, visibleTickerCount]);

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
    const maxIndex = Math.max(0, tickerItems.length - visibleTickerCount);

    setTickerIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  return (
    <div className="portal">
      <div className="ticker" aria-label="Latest updates">
        <span className="ticker-label">
          <span className="ticker-label-icon">⚑</span>
          Latest Updates
        </span>

        <div className="ticker-track" aria-live="polite">
          <div
            className="ticker-slides"
            style={{
              transform: `translateX(-${tickerIndex * (100 / visibleTickerCount)}%)`,
            } as React.CSSProperties}
          >
            {tickerItems.length > 0 ? tickerItems.map((item) => {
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
          disabled={tickerItems.length <= visibleTickerCount}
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

        <div className="content-layout">
          <div className="home-updates-stretch panelin">
            <UpdatesSection
              type={active}
              language={selectedLanguage}
              query={search}
              onQueryChange={setSearch}
              onTypeChange={setActive}
              showDateAndNewBadge={false}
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
