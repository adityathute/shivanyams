/* File Location: shivanyams/src/components/examination/ExaminationPage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 2ba5ec0880bc126fc9b26502159998aa0ecad54a
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared CategoryListingHeader (SDK Select) and useCategoryListingFilter provide category-specific localized ordering/filtering. Existing card layout, hero tags, loading, error and empty states retained; runtime verification pending. SDK Select reused for localized examination type filter; existing listing layout retained. Exam type and sort controls share CategoryListingHeader; existing filtering, options and localized labels retained. Rendered UI: SDK Select (1); app-local ExaminationCharacters, CategoryListingHeader, CategoryBadge, PortalFooter (4). CSS mapping: UpdatesSection.css (168 selector-list blocks, 130 distinct, 38 repeat occurrences); existing JobsPage.css retained. Runtime verification pending. Four loading rows and shared PortalEmptyState with existing SDK category icon; localized empty description and scoped shared CSS for available-height alignment. Existing populated rows, filters, hero and actions preserved. Browser/build verification pending.
 */
"use client";

import Link from "next/link";
import "./../../styles/legacy/components/portal/home/UpdatesSection.css";
import "./../../styles/legacy/components/jobs/JobsPage.css";

import { useMemo, useState } from "react";
import { Select } from "shivanya-ui";
import { examTypeLabels } from "./exam-copy";
import type { Language } from "shivanya-i18n";
import { ExaminationCharacters } from "./ExaminationCharacters";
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
import { categoryConfig, CategoryListingHeader, useCategoryListingFilter, getCategoryFilterEmptyText } from "../portal/category/CategoryGrid";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { PortalFooter } from "../portal/layout/footer/PortalFooter";
import { PortalEmptyState } from "../portal/category/PortalEmptyState";
import { priorityBadge } from "../portal/utils/priority-listing";
import { WorkflowListingDateBadge } from "../portal/utils/WorkflowListingDate";
import { baseDictionary, getBaseText } from "../../i18n/dictionaries/base";
import { FreshPostBadge } from "../portal/utils/FreshPostBadge";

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

  const [examType, setExamType] = useState("all");
  const typedExams = useMemo(() => examinations.filter(item => examType === "all" || item.examination_details?.exam_type === examType), [examinations, examType]);
  const { filter, setFilter, visiblePosts, now } = useCategoryListingFilter(typedExams, "application-priority");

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
      <div className="jobs-page category-listing-page">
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
                    <Link prefetch={false} className="portal-custom-tag" href={`/tags/${createPostSlug(tag)}`} key={tag}>
                      {tag}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="jobs-hero-visual" aria-hidden="true">
              <ExaminationCharacters />
            </div>
          </section>

          <section className={`jobs-updates panel updates-panel-language-${language}`} id="updates">
            <CategoryListingHeader
              title={t("latestExaminationUpdates")}
              count={visiblePosts.length}
              countLabel={t("updatesCount")}
              type="examination"
              language={language}
              filter={filter}
              onChange={setFilter}
              additionalFilter={
                <Select
                  className="category-listing-select"
                  size="sm"
                  aria-label={{ en: "Exam type", mr: "परीक्षेचा प्रकार", hi: "परीक्षा का प्रकार" }[language]}
                  value={examType}
                  options={[
                    { value: "all", label: { en: "All exam types", mr: "सर्व परीक्षा प्रकार", hi: "सभी परीक्षा प्रकार" }[language] },
                    ...Object.entries(examTypeLabels).map(([value, labels]) => ({ value, label: labels[language] })),
                  ]}
                  onChange={(event) => setExamType(event.target.value)}
                />
              }
            />

            <div className="update-list">
              {data.loading && visiblePosts.length === 0 ? (
                <div className="update-skeleton-list" aria-label="Loading examination updates" aria-busy="true">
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
              ) : visiblePosts.length ? (
                visiblePosts.map((item) => {
                  const workflowDate = priorityBadge(item, language, now);
                  return (
                  <Link prefetch={false}
                    className={`update-row${workflowDate ? " update-row-has-deadline update-row-workflow-date update-row-exam-application" : ""}`}
                    key={item.id}
                    href={`/exams/${item.slug || createPostSlug(item.title)}`}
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
              ) : data.failedTypes?.includes("examination") && data.error ? (
                <PortalEmptyState title={data.error || "Unable to load content right now."} icon={categoryConfig["exams"].icon} />
              ) : (
                <PortalEmptyState title={(filter !== "latest" && filter !== "application-priority") || examType !== "all" ? getCategoryFilterEmptyText(language) : t("noExaminationUpdates")} description={language === "en" ? "New examination updates will appear here as soon as they are published." : language === "mr" ? "नवीन परीक्षा अपडेट्स प्रकाशित झाल्यावर येथे दिसतील." : "नई परीक्षा अपडेट्स प्रकाशित होते ही यहाँ दिखाई देंगी।"} icon={categoryConfig["exams"].icon} />
              )}
            </div>
          </section>
        </main>
      </div>
      <PortalFooter />
    </>
  );
}
