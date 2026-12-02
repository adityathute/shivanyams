/* File Location: shivanyams/src/components/admitCard/AdmitCardsPage.tsx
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
import "./../../styles/legacy/components/admitCard/AdmitCardsPage.css";

import { useMemo } from "react";
import type { Language } from "shivanya-i18n";
import { AdmitCardsCharacters } from "./AdmitCardsCharacters";
import { getLocalizedPostSummary, getLocalizedPostTitle, usePortalData, useRefreshPortalDataOnMount } from "../portal/data/portal-data";
import { createPostSlug } from "../portal/post/PortalPostDetail";
import { CategoryBadge, getCategorySlugForType, getLocalizedCategoryLabel } from "../portal/category/CategoryGrid";
import { CategoryListingHeader, useCategoryListingFilter, getCategoryFilterEmptyText } from "../portal/category/CategoryGrid";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";

import { PortalFooter } from "../portal/layout/footer/PortalFooter";

import { baseDictionary, getBaseText } from "../../i18n/dictionaries/base";

export function AdmitCardsPage() {
  useRefreshPortalDataOnMount();

  const { data } = usePortalData();
  const { language } = usePortalLanguage();

  const t = (key: keyof typeof baseDictionary) =>
    getBaseText(key, language as Language);

  const admitCards = useMemo(
    () => data.items.filter((item) => item.type === "admit"),
    [data.items],
  );

  const { filter, setFilter, visiblePosts } = useCategoryListingFilter(admitCards);

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    admitCards.forEach((item) => {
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
  }, [admitCards]);



  return (
    <>
      <div className="admit-page">
        <main>
          <section className="admit-hero">
            <div className="admit-hero-content">
              <span className="admit-eyebrow">{t("admitEyebrow")}</span>

              <h1>
                {t("admitHeroTitleLine1")}
                <br />
                <span>{t("admitHeroTitleLine2")}</span>
              </h1>

              <p>{t("admitHeroDescription")}</p>

              {popularTags.length > 0 ? (
                <div className="admit-popular-tags portal-post-taxonomy" aria-label="Popular admit-card tags">
                  {popularTags.map((tag) => (
                    <a className="portal-custom-tag" href={`/tags/${createPostSlug(tag)}`} key={tag}>{tag}</a>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="admit-hero-visual" aria-hidden="true">
              <AdmitCardsCharacters />
            </div>
          </section>

          <section className="admit-updates panel" id="updates">
            <CategoryListingHeader
              title={t("latestAdmitCards")}
              count={visiblePosts.length}
              countLabel={t("updatesCount")}
              type="admit"
              language={language}
              filter={filter}
              onChange={setFilter}
            />

            <div className="update-list">
              {visiblePosts.length ? (
                visiblePosts.map((item) => (
                  <a
                    className="update-row"
                    key={item.id}
                    href={`/admit-cards/${item.slug || createPostSlug(item.title)}`}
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
                <div className="update-skeleton-list" aria-label="Loading admit cards" aria-busy="true">
                  {Array.from({ length: 2 }, (_, index) => (
                    <div className="update-skeleton-row" key={index} aria-hidden="true">
                      <span className="update-skeleton-badge" />
                      <span className="update-skeleton-copy">
                        <span className="update-skeleton-title" />
                        <span className="update-skeleton-summary" />
                      </span>
                    </div>
                  ))}
                </div>
              ) : data.failedTypes?.includes("admit") && data.error ? (
                <div className="empty-state empty-admit">{data.error}</div>
              ) : (
                <div className="empty-state empty-admit">
                   {filter !== "latest" ? getCategoryFilterEmptyText(language) : t("noAdmitCardsAvailable")}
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
