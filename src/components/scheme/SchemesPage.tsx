/*
 * File Location: shivanyams/src/components/scheme/SchemesPage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 2ba5ec0880bc126fc9b26502159998aa0ecad54a
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared CategoryListingHeader (SDK Select) and useCategoryListingFilter provide category-specific localized ordering/filtering. Existing card layout, hero tags, loading, error and empty states retained; runtime verification pending. Two localized SDK Select filters for government level and scheme category compose with existing sort. Shared CategoryListingHeader layout reused. Runtime pending. Four loading rows and shared PortalEmptyState with existing SDK category icon; localized empty description and scoped shared CSS for available-height alignment. Existing populated rows, filters, hero and actions preserved. Browser/build verification pending.
 */
"use client";

import Link from "next/link";
import "./../../styles/legacy/components/portal/home/UpdatesSection.css";
import "./../../styles/legacy/components/scheme/SchemesPage.css";

import { priorityBadge } from "../portal/utils/priority-listing";
import { WorkflowListingDateBadge } from "../portal/utils/WorkflowListingDate";
import { useMemo, useState } from "react";
import { Select } from "shivanya-ui";
import { schemeGovernmentLabels, schemeCategoryLabels, schemeGovernment, schemeCategory } from "./scheme-copy";
import type { Language } from "shivanya-i18n";
import { SchemesCharacters } from "./SchemesCharacters";
import { getLocalizedPostSummary, getLocalizedPostTitle, usePortalData, useRefreshPortalDataOnMount } from "../portal/data/portal-data";
import { slugify as createPostSlug } from "../../lib/slugify";
import { CategoryBadge, getCategorySlugForType, getLocalizedCategoryLabel } from "../portal/category/CategoryGrid";
import { categoryConfig, CategoryListingHeader, useCategoryListingFilter, getCategoryFilterEmptyText } from "../portal/category/CategoryGrid";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";

import { PortalFooter } from "../portal/layout/footer/PortalFooter";
import { PortalEmptyState } from "../portal/category/PortalEmptyState";
import { FreshPostBadge } from "../portal/utils/FreshPostBadge";

import {
  baseDictionary,
  getBaseText,
} from "../../i18n/dictionaries/base";

export function SchemesPage() {
  useRefreshPortalDataOnMount();
  const { data } = usePortalData();
  const { language } = usePortalLanguage();

  const t = (key: keyof typeof baseDictionary) =>
    getBaseText(key, language as Language);

  const schemes = useMemo(
    () => data.items.filter((item) => item.type === "scheme"),
    [data.items],
  );

  const [government, setGovernment] = useState("all");
  const [schemeKind, setSchemeKind] = useState("all");
  const filteredSchemes = useMemo(() => schemes.filter(item =>
    (government === "all" || schemeGovernment(item.scheme_details) === government) &&
    (schemeKind === "all" || schemeCategory(item.scheme_details) === schemeKind)
  ), [schemes, government, schemeKind]);
  const { filter, setFilter, visiblePosts, now } = useCategoryListingFilter(filteredSchemes, "scheme-priority");

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    schemes.forEach((item) => {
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
  }, [schemes]);


  return (
    <>
      <div className="schemes-page category-listing-page">
        <main>
          <section className="schemes-hero">
            <div className="schemes-hero-content">
              <span className="schemes-eyebrow">
                {t("schemesEyebrow")}
              </span>

              <h1>
                {t("schemesHeroTitleLine1")}
                <br />
                <span>{t("schemesHeroTitleLine2")}</span>
              </h1>

              <p>{t("schemesHeroDescription")}</p>

              {popularTags.length > 0 ? (
                <div className="schemes-popular-tags portal-post-taxonomy" aria-label="Popular scheme tags">
                  {popularTags.map((tag) => (
                    <Link prefetch={false} className="portal-custom-tag" href={`/tags/${createPostSlug(tag)}`} key={tag}>{tag}</Link>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="schemes-hero-visual" aria-hidden="true">
  <SchemesCharacters />

            </div>
          </section>

          <section className="schemes-updates panel" id="updates">
            <CategoryListingHeader
              title={t("latestGovernmentSchemes")}
              count={visiblePosts.length}
              countLabel={t("updatesCount")}
              type="scheme"
              language={language}
              filter={filter}
              onChange={setFilter}
              additionalFilter={<>
                <Select size="sm" className="category-listing-select" aria-label={{en:"Government level",mr:"सरकारचा स्तर",hi:"सरकार का स्तर"}[language]} value={government} options={[{value:"all",label:{en:"All Governments",mr:"सर्व सरकारे",hi:"सभी सरकारें"}[language]}, ...Object.entries(schemeGovernmentLabels).map(([value, labels]) => ({value,label:labels[language]}))]} onChange={event => setGovernment(event.target.value)} />
                <Select size="sm" className="category-listing-select" aria-label={{en:"Scheme category",mr:"योजनेचा प्रकार",hi:"योजना श्रेणी"}[language]} value={schemeKind} options={[{value:"all",label:{en:"All Categories",mr:"सर्व प्रकार",hi:"सभी श्रेणियाँ"}[language]}, ...Object.entries(schemeCategoryLabels).map(([value, labels]) => ({value,label:labels[language]}))]} onChange={event => setSchemeKind(event.target.value)} />
              </>}
            />

            <div className="update-list">
              {data.loading && visiblePosts.length === 0 ? (
                <div className="update-skeleton-list" aria-label="Loading schemes" aria-busy="true">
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
                    className={`update-row${workflowDate ? " update-row-has-deadline update-row-workflow-date" : ""}`}
                    key={item.id}
                    href={`/schemes/${item.slug || createPostSlug(item.title)}`}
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
              ) : data.failedTypes?.includes("scheme") && data.error ? (
                <PortalEmptyState title={data.error || "Unable to load content right now."} icon={categoryConfig["schemes"].icon} />
              ) : (
                <PortalEmptyState title={(filter !== "latest" && filter !== "scheme-priority") || government !== "all" || schemeKind !== "all" ? getCategoryFilterEmptyText(language) : t("noSchemesAvailable")} description={language === "en" ? "New schemes will appear here as soon as they are published." : language === "mr" ? "नवीन योजना प्रकाशित झाल्यावर येथे दिसतील." : "नई योजनाएँ प्रकाशित होते ही यहाँ दिखाई देंगी।"} icon={categoryConfig["schemes"].icon} />
              )}
            </div>
          </section>
        </main>
      </div>

      <PortalFooter />
    </>
  );
}