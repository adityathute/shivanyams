/* File Location: shivanyams/src/components/jobs/JobsPage.tsx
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
import "./../../styles/legacy/components/jobs/JobsPage.css";
import { useMemo } from "react";
import { getLocalizedPostSummary, getLocalizedPostTitle, usePortalData, useRefreshPortalDataOnMount } from "../portal/data/portal-data";
import { createPostSlug } from "../portal/post/PortalPostDetail";
import { CategoryBadge, getCategorySlugForType, getLocalizedCategoryLabel } from "../portal/category/CategoryGrid";
import { CategoryListingHeader, useCategoryListingFilter, getCategoryFilterEmptyText } from "../portal/category/CategoryGrid";

import { PortalFooter } from "../portal/layout/footer/PortalFooter";
import type { Language } from "shivanya-i18n";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { baseDictionary, getBaseText } from "../../i18n/dictionaries/base";
import { JobsCharacters } from "./JobsCharacters";
import {
  formatJobApplicationDeadline,
  getJobApplicationDeadline,
  getJobDeadlineStatus,
} from "../portal/utils/job-deadline";
import { PortalEmptyState } from "../portal/category/PortalEmptyState";

function isJobDeadlineRevised(item: import("../portal/data/portal-data").Item): boolean {
  const applicationEnd = item.important_dates?.find(
    (entry) => entry.date_type === "application_end",
  );
  return (
    applicationEnd?.date_format === "revised" ||
    applicationEnd?.date_format === "revised_with_time"
  );
}

function getExtendedDeadlineLabel(language: string): string {
  if (language === "mr") return "मुदतवाढ";
  if (language === "hi") return "तिथि बढ़ाई गई";
  return "Date Extended";
}

export function JobsPage() {
  useRefreshPortalDataOnMount();
  const { data } = usePortalData();
  const { language } = usePortalLanguage();

  const t = (key: keyof typeof baseDictionary) =>
    getBaseText(key, language as Language);

  const jobs = useMemo(
    () => data.items.filter((item) => item.type === "job"),
    [data.items],
  );

  const { filter, setFilter, visiblePosts } = useCategoryListingFilter(jobs);

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    jobs.forEach((item) => {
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
  }, [jobs]);

  return (
    <>
      <div className="jobs-page">
        <main>
          <section className="jobs-hero">
            <div className="jobs-hero-content">
              <span className="jobs-eyebrow">{t("jobsEyebrow")}</span>

              <h1>
                {t("jobsHeroTitleLine1")}
                <br />
                <span>{t("jobsHeroTitleLine2")}</span>
              </h1>

              <p>{t("jobsHeroDescription")}</p>

              {popularTags.length > 0 ? (
                <div className="jobs-popular-tags portal-post-taxonomy" aria-label="Popular job tags">
                  {popularTags.map((tag) => (
                    <a className="portal-custom-tag" href={`/tags/${createPostSlug(tag)}`} key={tag}>{tag}</a>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="jobs-hero-visual" aria-hidden="true">
              <JobsCharacters />
            </div>
          </section>

          <section className={`jobs-updates panel updates-panel-language-${language}`} id="updates">
            <CategoryListingHeader
              title={t("latestGovernmentJobs")}
              count={visiblePosts.length}
              countLabel={t("updatesCount")}
              type="job"
              language={language}
              filter={filter}
              onChange={setFilter}
            />

            <div className="update-list">
              {data.loading && jobs.length === 0 ? (
                <div className="update-skeleton-list" aria-label="Loading jobs" aria-busy="true">
                  {Array.from({ length: 2 }, (_, index) => (
                    <div className="update-skeleton-row" key={index} aria-hidden="true">
                      <span className="update-skeleton-badge" />
                      <span className="update-skeleton-copy"><span className="update-skeleton-title" /><span className="update-skeleton-summary" /></span>
                      <span className="update-skeleton-date" /><span className="update-skeleton-pill" />
                    </div>
                  ))}
                </div>
              ) : null}
              {!data.loading && jobs.length === 0 && data.failedTypes?.includes("job") ? <div className="empty-state empty-job">{language === "mr" ? "नोकऱ्या सध्या लोड करता आल्या नाहीत. कृपया पुन्हा प्रयत्न करा." : language === "hi" ? "नौकरियां अभी लोड नहीं हो सकीं। कृपया फिर से प्रयास करें।" : "Jobs could not be loaded right now. Please try again."}</div> : null}
              {visiblePosts.length ? (
                visiblePosts.map((item) => {
                  const applicationDeadline = getJobApplicationDeadline(item);
                  const deadlineStatus = applicationDeadline ? getJobDeadlineStatus(applicationDeadline) : "";
                  const deadlineRevised = applicationDeadline && isJobDeadlineRevised(item);

                  return (
                  <a
                    className={`update-row${applicationDeadline ? " update-row-has-deadline" : ""}`}
                    key={item.id}
                    href={`/jobs/${item.slug || createPostSlug(item.title)}`}
                  >
                    <CategoryBadge
                      category={getCategorySlugForType(item.type)}
                      label={getLocalizedCategoryLabel(item, language)}
                    />

                    <span className="update-title">
                      {getLocalizedPostTitle(item, language)}
                      <small>{getLocalizedPostSummary(item, language)}</small>
                    </span>

                    {applicationDeadline ? (
                      <span className="update-deadline-group">
                        {deadlineRevised && (
                          <span className="update-deadline-extended">
                            {getExtendedDeadlineLabel(language)}
                          </span>
                        )}
                        <time className={`update-application-deadline deadline-${deadlineStatus}`}>
                          {formatJobApplicationDeadline(applicationDeadline)}
                        </time>
                      </span>
                    ) : null}
                  </a>
                  );
                })
              ) : !data.loading && !data.failedTypes?.includes("job") ? (
                <PortalEmptyState title={filter !== "latest" ? getCategoryFilterEmptyText(language) : t("noJobsAvailable")} description={language === "en" ? "New opportunities will appear here as soon as they are published." : language === "mr" ? "नवीन संधी प्रकाशित झाल्यावर येथे दिसतील." : "नई भर्तियां प्रकाशित होते ही यहाँ दिखाई देंगी।"} icon="⌕" />
              ) : null}
            </div>
          </section>
        </main>
      </div>

      <PortalFooter />
    </>
  );
}
