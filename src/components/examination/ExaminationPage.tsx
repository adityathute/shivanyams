/* File Location: shivanyams/src/components/examination/ExaminationPage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 7a89401e8694c07efdea10ca50bbf62b11fae94d
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared CategoryListingHeader (SDK Select) and useCategoryListingFilter provide category-specific localized ordering/filtering. Existing card layout, hero tags, loading, error and empty states retained; runtime verification pending.
 */
"use client";

import "./../../styles/legacy/components/portal/home/UpdatesSection.css";
import "./../../styles/legacy/components/jobs/JobsPage.css";

import { useMemo } from "react";
import type { Language } from "shivanya-i18n";
import { ExaminationCharacters } from "./ExaminationCharacters";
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
import { CategoryListingHeader, useCategoryListingFilter, getCategoryFilterEmptyText } from "../portal/category/CategoryGrid";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { PortalFooter } from "../portal/layout/footer/PortalFooter";
import { baseDictionary, getBaseText } from "../../i18n/dictionaries/base";

export function ExaminationPage() {
  useRefreshPortalDataOnMount();
  const { data } = usePortalData();
  const { language } = usePortalLanguage();

  const t = (key: keyof typeof baseDictionary) =>
    getBaseText(key, language as Language);

  const examinations = useMemo(
    () =>
      data.items.filter((item) => item.type === "examination"),
    [data.items],
  );

  const { filter, setFilter, visiblePosts } = useCategoryListingFilter(examinations);

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    data.items
      .filter((item) => item.type === "examination")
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
  }, [data.items]);

  return (
    <>
      <div className="jobs-page">
        <main>
          <section className="jobs-hero">
            <div className="jobs-hero-content">
              <span className="jobs-eyebrow">{t("examinationEyebrow")}</span>
              <h1>
                {t("examinationHeroTitleLine1")}
                <br />
                <span>{t("examinationHeroTitleLine2")}</span>
              </h1>
              <p>{t("examinationHeroDescription")}</p>

              {popularTags.length > 0 ? (
                <div
                  className="jobs-popular-tags portal-post-taxonomy examination-popular-tags"
                  aria-label="Popular examination tags"
                >
                  {popularTags.map((tag) => (
                    <a className="portal-custom-tag" href={`/tags/${createPostSlug(tag)}`} key={tag}>
                      {tag}
                    </a>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="jobs-hero-visual" aria-hidden="true">
              <ExaminationCharacters />
            </div>
          </section>

          <section className="jobs-updates panel updates-panel-language-${language}" id="updates">
            <CategoryListingHeader
              title={t("latestExaminationUpdates")}
              count={visiblePosts.length}
              countLabel={t("updatesCount")}
              type="examination"
              language={language}
              filter={filter}
              onChange={setFilter}
            />

            <div className="update-list">
              {data.loading && examinations.length === 0 ? (
                <div className="update-skeleton-list" aria-label="Loading examination updates" aria-busy="true">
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
              ) : visiblePosts.length ? (
                visiblePosts.map((item) => (
                  <a
                    className="update-row"
                    key={item.id}
                    href={`/exams/${item.slug || createPostSlug(item.title)}`}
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
              ) : data.failedTypes?.includes("examination") && data.error ? (
                <div className="empty-state empty-exam">{data.error}</div>
              ) : (
                <div className="empty-state empty-exam">
                  {filter !== "latest" ? getCategoryFilterEmptyText(language) : t("noExaminationUpdates")}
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
