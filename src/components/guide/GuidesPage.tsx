/* File Location: shivanyams/src/components/guide/GuidesPage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 7a89401e8694c07efdea10ca50bbf62b11fae94d
 * Both repositories are read-only references.
 */
"use client";

// Cleanup Status: Cleanup Pending
// Cleanup Info: Shared CategoryListingHeader (SDK Select) and useCategoryListingFilter provide category-specific localized ordering/filtering. Existing card layout, hero tags, loading, error and empty states retained; runtime verification pending.

import "./../../styles/legacy/components/portal/home/UpdatesSection.css";
import "./../../styles/legacy/components/guide/GuidesPage.css";

import { useMemo, useState } from "react";
import type { Language } from "shivanya-i18n";
import { GuidesCharacters } from "./GuidesCharacters";
import {
  getLocalizedPostSummary,
  getLocalizedPostTitle,
  usePortalData,
  useRefreshPortalDataOnMount,
} from "../portal/data/portal-data";
import { createPostSlug } from "../portal/post/PortalPostDetail";
import {
  CategoryBadge,
  getCategorySlugForType,
  getLocalizedCategoryLabel,
} from "../portal/category/CategoryGrid";
import { CategoryListingHeader, useCategoryListingFilter } from "../portal/category/CategoryGrid";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";

import { PortalFooter } from "../portal/layout/footer/PortalFooter";

import { baseDictionary, getBaseText } from "../../i18n/dictionaries/base";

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

  const [query, setQuery] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const copy = {
    en: {
      search: "Search guides",
      clear: "Clear filters",
      none: "No guides match your search.",
      tags: "Popular tags",
    },
    mr: {
      search: "मार्गदर्शिका शोधा",
      clear: "फिल्टर काढा",
      none: "तुमच्या शोधाशी जुळणारी मार्गदर्शिका सापडली नाही.",
      tags: "लोकप्रिय टॅग",
    },
    hi: {
      search: "मार्गदर्शिकाएँ खोजें",
      clear: "फ़िल्टर हटाएँ",
      none: "आपकी खोज से मेल खाती कोई मार्गदर्शिका नहीं मिली।",
      tags: "लोकप्रिय टैग",
    },
  }[language];
  const guideLoadFailed = Boolean(
    data.error &&
    (!data.failedTypes?.length || data.failedTypes.includes("guide")),
  );
  const term = query.trim().toLocaleLowerCase();
  const matches = guides.filter((item) => {
    const tags = item.tags.map((tag) => tag.trim().toLocaleLowerCase());
    return (
      (!tagFilter || tags.includes(tagFilter)) &&
      [
        getLocalizedPostTitle(item, language),
        getLocalizedPostSummary(item, language),
        ...tags,
      ].some((value) => value.toLocaleLowerCase().includes(term))
    );
  });

  const { filter, setFilter, visiblePosts } = useCategoryListingFilter(matches);

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    guides.forEach((item) => {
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
  }, [guides]);

  return (
    <>
      <div className="guides-page">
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

              <label className="guides-search">
                <input
                  type="search"
                  value={query}
                  aria-label={copy.search}
                  placeholder={copy.search}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>

              {popularTags.length > 0 ? (
                <div
                  className="guides-popular-tags portal-post-taxonomy"
                  role="group"
                  aria-label={copy.tags}
                >
                  {popularTags.map((tag) => (
                    <button
                      type="button"
                      aria-pressed={tagFilter === tag}
                      onClick={() => setTagFilter(tagFilter === tag ? "" : tag)}
                      key={tag}
                    >
                      #{tag}
                    </button>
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

            {(query || tagFilter) && (
              <button
                type="button"
                className="guides-clear"
                onClick={() => {
                  setQuery("");
                  setTagFilter("");
                }}
              >
                {copy.clear}
              </button>
            )}
            <div className="update-list">
              {guideLoadFailed ? (
                <div className="empty-state empty-guide" role="alert">
                  {data.error}
                </div>
              ) : visiblePosts.length ? (
                visiblePosts.map((item) => (
                  <a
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
                      <small>{getLocalizedPostSummary(item, language)}</small>
                    </span>
                  </a>
                ))
              ) : data.loading ? (
                <div
                  className="update-skeleton-list"
                  aria-label="Loading guides and articles"
                  aria-busy="true"
                >
                  {Array.from({ length: 2 }, (_, index) => (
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
                <div className="empty-state empty-guide" role="status">
                  {guides.length ? copy.none : t("noGuidesAvailable")}
                </div>
              )}
            </div>
          </section>
        </main>
      </div>

      <PortalFooter />
    </>
  );
}
