/* File Location: shivanyams/src/components/jobs/JobsPage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 8110e581a0daa1c3297baf0c61cb34a3e9a4d551
 * Both repositories are read-only references.
 */
"use client";

// Cleanup Status: Cleanup Pending
// Cleanup Info: Jobs listing reuses shared CategoryListingHeader, CategoryBadge, PortalEmptyState, JobsCharacters and PortalFooter; existing GovernmentJobIcon through categoryConfig. Four loading rows, responsive matching empty/error state, existing sorting, deadlines and hero retained. Legacy CSS mapping and browser/build verification pending.

import Link from "next/link";
import "./../../styles/legacy/components/portal/home/UpdatesSection.css";
import "./../../styles/legacy/components/jobs/JobsPage.css";
import { useMemo } from "react";
import {
  getLocalizedPostSummary,
  getLocalizedPostTitle,
  usePortalData,
  useRefreshPortalDataOnMount,
} from "../portal/data/portal-data";
import { slugify as createPostSlug } from "../../lib/slugify";
import {
  CategoryBadge,
  categoryConfig,
  getCategorySlugForType,
  getLocalizedCategoryLabel,
} from "../portal/category/CategoryGrid";
import {
  CategoryListingHeader,
  useCategoryListingFilter,
  getCategoryFilterEmptyText,
} from "../portal/category/CategoryGrid";

import { PortalFooter } from "../portal/layout/footer/PortalFooter";
import type { Language } from "shivanya-i18n";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { baseDictionary, getBaseText } from "../../i18n/dictionaries/base";
import { JobsCharacters } from "./JobsCharacters";
import {
  formatJobApplicationDeadline,
  getJobApplicationDeadline,
  getJobDeadlineStatus,
  getJobListingBadge,
} from "../portal/utils/job-deadline";
import { PortalEmptyState } from "../portal/category/PortalEmptyState";
import { FreshPostBadge } from "../portal/utils/FreshPostBadge";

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

  const { filter, setFilter, visiblePosts, now } = useCategoryListingFilter(
    jobs,
    "current-recruitment",
  );
  const hasLoadError =
    !data.jobsReady && Boolean(data.failedTypes?.includes("job"));

  const isLoading = !data.jobsReady && !hasLoadError;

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
      <div className="jobs-page jobs-listing-page">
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
                <div
                  className="jobs-popular-tags portal-post-taxonomy"
                  aria-label="Popular job tags"
                >
                  {popularTags.map((tag) => (
                    <Link prefetch={false}
                      className="portal-custom-tag"
                      href={`/tags/${createPostSlug(tag)}`}
                      key={tag}
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="jobs-hero-visual" aria-hidden="true">
              <JobsCharacters />
            </div>
          </section>

          <section
            className={`jobs-updates panel updates-panel-language-${language}`}
            id="updates"
            aria-busy={isLoading}
          >
            <CategoryListingHeader
              title={t("latestGovernmentJobs")}
              count={isLoading || hasLoadError ? 0 : visiblePosts.length}
              countLabel={t("updatesCount")}
              type="job"
              language={language}
              filter={filter}
              onChange={setFilter}
            />

            <div className="update-list">
              {isLoading ? (
                <div
                  className="update-skeleton-list"
                  aria-label="Loading jobs"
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
                      <span className="update-skeleton-date" />
                    </div>
                  ))}
                </div>
              ) : null}
              {hasLoadError ? (
                <PortalEmptyState
                  title={
                    language === "mr"
                      ? "नोकऱ्या सध्या लोड करता आल्या नाहीत. कृपया पुन्हा प्रयत्न करा."
                      : language === "hi"
                        ? "नौकरियां अभी लोड नहीं हो सकीं। कृपया फिर से प्रयास करें।"
                        : "Jobs could not be loaded right now. Please try again."
                  }
                  icon={categoryConfig.jobs.icon}
                />
              ) : null}
              {!isLoading && !hasLoadError && visiblePosts.length ? (
                visiblePosts.map((item) => {
                  const applicationDeadline = getJobApplicationDeadline(item);
                  const deadlineStatus = applicationDeadline
                    ? getJobDeadlineStatus(applicationDeadline)
                    : "";
                  const jobBadge = applicationDeadline ? getJobListingBadge(item, language) : null;

                  return (
                    <Link prefetch={false}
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
                        <FreshPostBadge item={item} language={language} now={now} />
                        <small>{getLocalizedPostSummary(item, language)}</small>
                      </span>

                      {applicationDeadline ? (
                        <span className="update-deadline-group">
                          {jobBadge && (
                            <span className={`update-deadline-extended update-job-badge-${jobBadge.kind}`}>
                              {jobBadge.label}
                            </span>
                          )}
                          <time
                            className={`update-application-deadline deadline-${deadlineStatus}`}
                          >
                            {formatJobApplicationDeadline(applicationDeadline)}
                          </time>
                        </span>
                      ) : null}
                    </Link>
                  );
                })
              ) : !isLoading && !hasLoadError ? (
                <PortalEmptyState
                  title={
                    filter === "current-recruitment" && data.jobsComplete === false
                      ? {
                          en: "No current recruitment in the available listings. Checking remaining jobs.",
                          mr: "उपलब्ध यादीत चालू भरती नाही. उर्वरित नोकऱ्या तपासत आहोत.",
                          hi: "उपलब्ध सूची में वर्तमान भर्ती नहीं है। शेष नौकरियां जांची जा रही हैं।",
                        }[language]
                      : filter === "current-recruitment"
                      ? {
                          en: "No current recruitment available.",
                          mr: "सध्या कोणतीही भरती सुरू नाही.",
                          hi: "अभी कोई भर्ती चालू नहीं है।",
                        }[language]
                      : filter !== "latest"
                        ? getCategoryFilterEmptyText(language)
                        : t("noJobsAvailable")
                  }
                  description={
                    language === "en"
                      ? "New opportunities will appear here as soon as they are published."
                      : language === "mr"
                        ? "नवीन संधी प्रकाशित झाल्यावर येथे दिसतील."
                        : "नई भर्तियां प्रकाशित होते ही यहाँ दिखाई देंगी।"
                  }
                  icon={categoryConfig.jobs.icon}
                />
              ) : null}
            </div>
          </section>
        </main>
      </div>

      <PortalFooter />
    </>
  );
}
