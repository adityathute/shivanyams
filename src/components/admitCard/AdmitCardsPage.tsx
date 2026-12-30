/* File Location: shivanyams/src/components/admitCard/AdmitCardsPage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 2ba5ec0880bc126fc9b26502159998aa0ecad54a
 * Both repositories are read-only references.
 */
"use client";

// Cleanup Status: Cleanup Pending
// Cleanup Info: Shared CategoryListingHeader (SDK Select) and useCategoryListingFilter provide category-specific localized ordering/filtering. Existing card layout, hero tags, loading, error and empty states retained; runtime verification pending. Four loading rows and shared PortalEmptyState with existing SDK category icon; localized empty description and scoped shared CSS for available-height alignment. Existing populated rows, filters, hero and actions preserved. Browser/build verification pending.



import Link from "next/link";
import "./../../styles/legacy/components/portal/home/UpdatesSection.css";
import "./../../styles/legacy/components/admitCard/AdmitCardsPage.css";

import { useMemo } from "react";
import type { Language } from "shivanya-i18n";
import { AdmitCardsCharacters } from "./AdmitCardsCharacters";
import { getLocalizedPostSummary, getLocalizedPostTitle, usePortalData, useRefreshPortalDataOnMount } from "../portal/data/portal-data";
import { slugify as createPostSlug } from "../../lib/slugify";
import { CategoryBadge, getCategorySlugForType, getLocalizedCategoryLabel } from "../portal/category/CategoryGrid";
import { categoryConfig, CategoryListingHeader, useCategoryListingFilter, getCategoryFilterEmptyText } from "../portal/category/CategoryGrid";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";

import { PortalFooter } from "../portal/layout/footer/PortalFooter";
import { PortalEmptyState } from "../portal/category/PortalEmptyState";
import { FreshPostBadge } from "../portal/utils/FreshPostBadge";
import { getWorkflowListingDate } from "../portal/utils/job-deadline";
import { WorkflowListingDateBadge } from "../portal/utils/WorkflowListingDate";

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

  const { filter, setFilter, visiblePosts, now } = useCategoryListingFilter(admitCards, "exam-priority");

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
      <div className="admit-page category-listing-page">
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
                    <Link prefetch={false} className="portal-custom-tag" href={`/tags/${createPostSlug(tag)}`} key={tag}>{tag}</Link>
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
                visiblePosts.map((item) => {
                  const workflowDate = getWorkflowListingDate(item, language, now);
                  return (
                  <Link prefetch={false}
                    className={`update-row${workflowDate ? " update-row-has-deadline update-row-workflow-date" : ""}`}
                    key={item.id}
                    href={`/admit-cards/${item.slug || createPostSlug(item.title)}`}
                  >
                    <CategoryBadge
                      category={getCategorySlugForType(item.type)}
                      label={getLocalizedCategoryLabel(item, language)}
                    />

                    <span className="update-title">
                      {getLocalizedPostTitle(item, language)}
                      <FreshPostBadge item={item} language={language} />
                      <small>{getLocalizedPostSummary(item, language)}</small>
                    </span>
                    {workflowDate && <WorkflowListingDateBadge value={workflowDate} />}
                  </Link>
                  );
                })
               ) : data.loading ? (
                <div className="update-skeleton-list" aria-label="Loading admit cards" aria-busy="true">
                  {Array.from({ length: 4 }, (_, index) => (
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
                <PortalEmptyState title={data.error || "Unable to load content right now."} icon={categoryConfig["admit-cards"].icon} />
              ) : (
                <PortalEmptyState title={filter !== "latest" && filter !== "exam-priority" ? getCategoryFilterEmptyText(language) : t("noAdmitCardsAvailable")} description={language === "en" ? "New admit cards will appear here as soon as they are published." : language === "mr" ? "नवीन हॉल तिकीट प्रकाशित झाल्यावर येथे दिसतील." : "नए एडमिट कार्ड प्रकाशित होते ही यहाँ दिखाई देंगे।"} icon={categoryConfig["admit-cards"].icon} />
              )}
            </div>
          </section>
        </main>
      </div>

      <PortalFooter />
    </>
  );
}
