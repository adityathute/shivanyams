/* File Location: shivanyams/src/components/guide/GuidesPage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 2ba5ec0880bc126fc9b26502159998aa0ecad54a
 * Both repositories are read-only references.
 */
"use client";

// Cleanup Status: Cleanup Pending
// Cleanup Info: Popular guide tags follow other category pages: ranked admin tags link to the shared tag route, with no local toggle or clear action. UI: 4 app-local components (GuidesCharacters, CategoryBadge, CategoryListingHeader, PortalFooter); SDK Select indirectly through CategoryListingHeader. SDK Chip/Badge inspected previously; native links match the category navigation pattern. CSS mapping: GuidesPage.css, UpdatesSection.css and shared taxonomy styles in PortalPostDetail.css. Legacy CSS and runtime verification pending. Four loading rows and shared PortalEmptyState with existing SDK category icon; localized empty description and scoped shared CSS for available-height alignment. Existing populated rows, filters, hero and actions preserved. Browser/build verification pending.

import Link from "next/link";
import "./../../styles/legacy/components/portal/home/UpdatesSection.css";
import "./../../styles/legacy/components/guide/GuidesPage.css";

import { useMemo } from "react";
import type { Language } from "shivanya-i18n";
import { GuidesCharacters } from "./GuidesCharacters";
import {
  getLocalizedPostSummary,
  getLocalizedPostTitle,
  usePortalData,
  useRefreshPortalDataOnMount,
} from "../portal/data/portal-data";
import { slugify as createPostSlug } from "../../lib/slugify";
import {
  CategoryBadge,
  getCategorySlugForType,
  getLocalizedCategoryLabel,
} from "../portal/category/CategoryGrid";
import { categoryConfig, CategoryListingHeader, getCategoryFilterEmptyText, useCategoryListingFilter } from "../portal/category/CategoryGrid";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";

import { PortalFooter } from "../portal/layout/footer/PortalFooter";
import { PortalEmptyState } from "../portal/category/PortalEmptyState";
import { FreshPostBadge } from "../portal/utils/FreshPostBadge";

import { baseDictionary, getBaseText } from "../../i18n/dictionaries/base";

function normalizeGuideTag(tag: string) {
  return String(tag || "").trim().replace(/^#+\s*/, "").trim().toLocaleLowerCase();
}

export function GuidesPage() {
  useRefreshPortalDataOnMount();

  const { data } = usePortalData();
  const { language } = usePortalLanguage();

  const t = (key: keyof typeof baseDictionary) =>
    getBaseText(key, language as Language);

  const guides = useMemo(
    () => data.items.filter((item) => item.type === "guide"),
    [data.items],
  );

  const popularTagsLabel = { en: "Popular guide tags", mr: "लोकप्रिय टॅग", hi: "लोकप्रिय टैग" }[language];
  const guideLoadFailed = Boolean(
    data.error &&
    (!data.failedTypes?.length || data.failedTypes.includes("guide")),
  );
  const { filter, setFilter, visiblePosts, now } = useCategoryListingFilter(guides);

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    guides.forEach((item) => {
      (Array.isArray(item.tags) ? item.tags : []).forEach((tag) => {
        const normalized = normalizeGuideTag(tag);
        if (!normalized || !createPostSlug(normalized)) return;
        counts.set(normalized, (counts.get(normalized) || 0) + 1);
      });
    });
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10)
      .map(([tag]) => tag);
  }, [guides]);

  return (
    <>
      <div className="guides-page category-listing-page">
        <main>
          <section className="guides-hero">
            <div className="guides-hero-content">
              <span className="guides-eyebrow">{t("guidesEyebrow")}</span>

              <h1>
                {t("guidesHeroTitleLine1")}
                <br />
                <span>{t("guidesHeroTitleLine2")}</span>
              </h1>

              <p>{t("guidesHeroDescription")}</p>

              {popularTags.length > 0 ? (
                <div
                  className="guides-popular-tags portal-post-taxonomy"
                  aria-label={popularTagsLabel}
                >
                  {popularTags.map((tag) => (
                    <Link prefetch={false} className="portal-custom-tag" href={`/tags/${createPostSlug(tag)}`} key={tag}>{tag}</Link>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="guides-hero-visual" aria-hidden="true">
              <GuidesCharacters />
            </div>
          </section>

          <section className="guides-updates panel" id="updates">
            <CategoryListingHeader
              title={t("latestGuidesArticles")}
              count={visiblePosts.length}
              countLabel={t("updatesCount")}
              type="guide"
              language={language}
              filter={filter}
              onChange={setFilter}
            />

            <div className="update-list">
              {guideLoadFailed ? (
                <PortalEmptyState title={data.error || "Unable to load content right now."} icon={categoryConfig["guides"].icon} />
              ) : visiblePosts.length ? (
                visiblePosts.map((item) => (
                  <Link prefetch={false}
                    className="update-row"
                    key={item.id}
                    href={`/guides/${item.slug || createPostSlug(item.title)}`}
                  >
                    <CategoryBadge
                      category={getCategorySlugForType(item.type)}
                      label={getLocalizedCategoryLabel(item, language)}
                    />

                    <span className="update-title">
                      {getLocalizedPostTitle(item, language)}
                      <FreshPostBadge item={item} language={language} now={now} />
                      <small>{getLocalizedPostSummary(item, language)}</small>
                    </span>
                  </Link>
                ))
              ) : data.loading ? (
                <div
                  className="update-skeleton-list"
                  aria-label="Loading guides and articles"
                  aria-busy="true"
                >
                  {Array.from({ length: 4 }, (_, index) => (
                    <div
                      className="update-skeleton-row"
                      key={index}
                      aria-hidden="true"
                    >
                      <span className="update-skeleton-badge" />
                      <span className="update-skeleton-copy">
                        <span className="update-skeleton-title" />
                        <span className="update-skeleton-summary" />
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <PortalEmptyState title={guides.length ? getCategoryFilterEmptyText(language) : t("noGuidesAvailable")} description={language === "en" ? "New guides will appear here as soon as they are published." : language === "mr" ? "नवीन मार्गदर्शन प्रकाशित झाल्यावर येथे दिसेल." : "नए मार्गदर्शक प्रकाशित होते ही यहाँ दिखाई देंगे।"} icon={categoryConfig["guides"].icon} />
              )}
            </div>
          </section>
        </main>
      </div>

      <PortalFooter />
    </>
  );
}
