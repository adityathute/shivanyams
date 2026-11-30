/*
 * File Location: shivanyams/src/components/portal/home/UpdatesSection.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: a3e802f7ba90b45a1d57fd180d9672e768de93fd
 * Both repositories are read-only references.
 * Cleanup Status: Clean
 * Cleanup Info: Clean. Removed duplicate job-deadline extraction, status and date-format helpers; now reuses shared ../utils/job-deadline utilities. Keeps the revised-deadline label logic local. Uses shared PortalEmptyState and CategoryBadge; legacy CSS migration remains separately tracked in stylesheet inventory.
 */
"use client";

import "./../../../styles/legacy/components/portal/home/UpdatesSection.css";
import Link from "next/link";
import { ArrowRightIcon } from "shivanya-ui";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  getPortalApiUrl,
  CategoryBadge,
  getCategorySlugForType,
  categoryConfig,
  getCategoryTitle,
  normalizeCategorySlug,
  STATIC_PORTAL_CATEGORIES,
  type Category,
  type Language,
} from "../category/CategoryGrid";

import { getPortalText } from "../../../i18n/dictionaries/portal-dictionary";

import type { Item, ItemType } from "../data/portal-data";
import { usePortalData } from "../data/portal-data";
import { createPostSlug } from "../post/PortalPostDetail";
import { authenticatedFetch } from "../../../lib/authenticated-fetch";
import { PortalEmptyState } from "../category/PortalEmptyState";
import { getJobApplicationDeadline, getJobDeadlineStatus, formatJobApplicationDeadline } from "../utils/job-deadline";
import { formatCompactCount, matchesPostSearch } from "../search/search-utils";
import { isPortalCategoryEnabled } from "../../../../src/features/category-access";

type Props = {
  type?: ItemType | "all";
  title?: string;
  query?: string;
  language?: Language;
  onQueryChange?: (value: string) => void;
  onTypeChange?: (value: ItemType | "all") => void;
  showFilters?: boolean;
  showDateAndNewBadge?: boolean;
  showNewBadge?: boolean;
  limit?: number | null;
  showViewAll?: boolean;
  viewAllHref?: string;
  paginate?: boolean;
  homePagination?: boolean;
  searchAllFields?: boolean;
  showJobDeadlines?: boolean;
  showExtendedJobDeadlinesOnly?: boolean;
  showLoadingSkeleton?: boolean;
};

interface CategoryApiResponse {
  results?: Category[];
}

function getLocalizedValue(
  language: Language,
  en?: string,
  mr?: string,
  hi?: string,
): string {
  const values: Record<Language, string> = {
    en: en?.trim() || "",
    mr: mr?.trim() || "",
    hi: hi?.trim() || "",
  };

  return values[language] || values.en || values.mr || values.hi || "";
}

function getItemTitle(item: Item, language: Language): string {
  return (
    getLocalizedValue(language, item.title_en, item.title_mr, item.title_hi) ||
    item.title?.trim() ||
    ""
  );
}

function getItemDescription(item: Item, language: Language): string {
  return (
    getLocalizedValue(
      language,
      item.summary_en,
      item.summary_mr,
      item.summary_hi,
    ) ||
    item.description?.trim() ||
    ""
  );
}

function getItemCategory(item: Item, language: Language): string {
  return getLocalizedValue(
    language,
    item.category_en,
    item.category_mr,
    item.category_hi,
  );
}

function renderSearchHighlight(value: string, query: string) {
  const terms = [...new Set(query.trim().split(/\s+/).filter(Boolean))].sort(
    (a, b) => b.length - a.length,
  );
  if (!terms.length || !value) return value;

  const escapedTerms = terms.map((term) =>
    Array.from(term)
      .map((character) =>
        "\\^$.*+?()[]{}|".includes(character) ? "\\" + character : character,
      )
      .join(""),
  );
  const matcher = new RegExp("(" + escapedTerms.join("|") + ")", "giu");
  const parts = value.split(matcher);

  return parts.map((part, index) =>
    terms.some((term) => part.toLocaleLowerCase() === term.toLocaleLowerCase()) ? (
      <mark className="search-query-highlight" key={index}>{part}</mark>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}
function isJobDeadlineRevised(item: Item): boolean {
  const applicationEnd = item.important_dates?.find(
    (entry) => entry.date_type === "application_end",
  );

  return (
    applicationEnd?.date_format === "revised" ||
    applicationEnd?.date_format === "revised_with_time"
  );
}

function getExtendedDeadlineLabel(language: Language): string {
  if (language === "mr") return "मुदतवाढ";
  if (language === "hi") return "तिथि बढ़ाई गई";
  return "Date Extended";
}

function getPostHref(item: Item): string {
  const slug = item.slug || createPostSlug(item.title);

  switch (item.type) {
    case "job":
      return `/jobs/${slug}`;

    case "scheme":
      return `/schemes/${slug}`;

    case "examination":
    case "exam":
      return `/exams/${slug}`;

    case "admit":
      return `/admit-cards/${slug}`;

    case "result":
      return `/results/${slug}`;

    case "guide":
      return `/guides/${slug}`;

    case "video":
      return `/videos/${slug}`;

    case "tool":
      return `/tools/${slug}`;

    default:
      return "#";
  }
}

export function UpdatesSection({
  type = "all",
  title,
  query = "",
  language = "mr",
  onQueryChange,
  onTypeChange,
  showFilters = true,
  showDateAndNewBadge = true,
  showNewBadge = true,
  limit = 20,
  showViewAll = true,
  viewAllHref = "/updates",
  paginate = false,
  homePagination = false,
  searchAllFields = false,
  showJobDeadlines = false,
  showExtendedJobDeadlinesOnly = false,
  showLoadingSkeleton = false,
}: Props) {
  const { data } = usePortalData();

  const [categories, setCategories] = useState<Category[]>(STATIC_PORTAL_CATEGORIES.filter((category) => isPortalCategoryEnabled(category.slug)));
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const sectionTitle = title ?? getPortalText("updatesTitle", language);

  // Load actual categories from Django API
  useEffect(() => {
    const controller = new AbortController();
    const cacheKey = "shivanyams-portal-categories";

    // Show the last successful category list immediately, before revalidating.
    try {
      const cached = window.sessionStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as Category[];
        if (Array.isArray(parsed) && parsed.length) setCategories(parsed);
      }
    } catch {
      // Keep the locally defined categories if the browser cache is unavailable.
    }

    async function fetchCategories() {
      try {
        const response = await authenticatedFetch(getPortalApiUrl("categories/"), {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Category request failed (${response.status})`);
        }

        const payload: Category[] | CategoryApiResponse = await response.json();

        const result = Array.isArray(payload)
          ? payload
          : (payload.results ?? []);

        const activeCategories = result.filter(
          (category) => (category.is_active ?? category.active ?? false) && isPortalCategoryEnabled(category.slug),
        );

        if (activeCategories.length) {
          setCategories(activeCategories);
          try {
            window.sessionStorage.setItem(cacheKey, JSON.stringify(activeCategories));
          } catch {
            // Category navigation remains available from the local fallback.
          }
        } else {
          setCategories(STATIC_PORTAL_CATEGORIES.filter((category) => isPortalCategoryEnabled(category.slug)));
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Category loading failed:", error);
        }
      }
    }

    fetchCategories();

    return () => controller.abort();
  }, []);

  // Localized database content and search
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();

    const sorted = data.items
      .filter((item) => {
        if (!isPortalCategoryEnabled(getCategorySlugForType(item.type))) return false;
        const matchesType = type === "all" || item.type === type;

        const title = getItemTitle(item, language);
        const description = getItemDescription(item, language);
        const category = getItemCategory(item, language);

        const matchesQuery = searchAllFields
          ? matchesPostSearch(item, query)
          : !term ||
            [title, description, category].some((value) =>
              value.toLocaleLowerCase().includes(term),
            );

        return matchesType && matchesQuery;
      })
      .sort((a, b) => {
        return (
          new Date(b.date || "").getTime() - new Date(a.date || "").getTime()
        );
      });

    return limit == null ? sorted : sorted.slice(0, limit);
  }, [data.items, query, type, language, limit, searchAllFields]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleItems = (paginate || homePagination)
    ? filtered.slice((page - 1) * pageSize, page * pageSize)
    : filtered;
  const firstItem = filtered.length ? (page - 1) * pageSize + 1 : 0;
  const lastItem = Math.min(page * pageSize, filtered.length);
  // When the selected page is full, let the results list grow naturally and
  // place pagination after the final visible post instead of pinning it.
  const paginationFlowsAfterPosts = paginate && visibleItems.length >= pageSize;

  useEffect(() => {
    setPage(1);
  }, [pageSize]);

  useEffect(() => {
    setPage(1);
  }, [type, query]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const panel = panelRef.current;
    const outer = panel?.parentElement;
    if (!panel || !outer || !homePagination || filtered.length <= 15 || visibleItems.length >= pageSize) return;
    const media = window.matchMedia('(min-width: 1101px)');
    const update = () => {
      if (!media.matches) { panel.style.removeProperty('--home-updates-min-height'); return; }
      const rect = outer.getBoundingClientRect();
      const sidebar = outer.parentElement?.querySelector<HTMLElement>('.right-column');
      const offset = parseFloat(getComputedStyle(panel).top) || 0;
      const viewport = document.documentElement.clientHeight;
      const list = panel.querySelector<HTMLElement>('.update-list');
      const postsHeight = list ? Array.from(list.children).reduce((sum, row) => sum + row.getBoundingClientRect().height, 0) : 0;
      const chromeHeight = Array.from(panel.children).reduce((sum, child) => child === list ? sum : sum + child.getBoundingClientRect().height, 0);
      const naturalHeight = postsHeight + chromeHeight;
      const gapLimit = Math.min(viewport * 0.15, Math.max(48, postsHeight * 0.5));
      const remaining = Math.max(0, Math.min((sidebar?.offsetHeight ?? rect.height) - offset - 2, viewport - Math.max(16, rect.top) - 16, rect.bottom - Math.max(16, rect.top)));
      const available = Math.min(remaining, naturalHeight + gapLimit);
      panel.style.setProperty('--home-updates-min-height', `${available}px`);
    };
    const observer = new ResizeObserver(update);
    const sidebar = outer.parentElement?.querySelector('.right-column');
    if (sidebar) observer.observe(sidebar);
    const positionObserver = new MutationObserver(update);
    if (outer.parentElement) positionObserver.observe(outer.parentElement, { attributes: true, attributeFilter: ['style'] });
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
    return () => {
      observer.disconnect();
      positionObserver.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      panel.style.removeProperty('--home-updates-min-height');
    };
  }, [homePagination, filtered.length, visibleItems.length, pageSize]);

  const dateLocale =
    language === "en" ? "en-IN" : language === "hi" ? "hi-IN" : "mr-IN";

  return (
    <section ref={panelRef} className={`updates-panel updates-panel-language-${language}${showDateAndNewBadge || paginate ? "" : " updates-panel-home"}${homePagination && visibleItems.length >= pageSize ? " updates-panel-home-full" : ""}${paginate ? " jobs-updates" : ""}${searchAllFields ? " updates-panel-search-results" : ""}${paginationFlowsAfterPosts ? " updates-panel-pagination-flow" : ""} panelin`} id="updates">
      <div className="section-heading">
        <h2>{sectionTitle}</h2>

        {paginate ? (
          <span className="updates-total-count">
            {formatCompactCount(filtered.length)} {language === "mr" ? "पोस्ट" : language === "hi" ? "पोस्ट" : "posts"}
          </span>
        ) : null}

        {showViewAll ? (
          <Link className="updates-view-all" href={viewAllHref}>
            {getPortalText("viewAll", language)}
            <ArrowRightIcon size={15} />
          </Link>
        ) : null}
      </div>

      {showFilters && (
        <div className="filter-row">
          <button
            type="button"
            className={type === "all" ? "selected" : ""}
            onClick={() => onTypeChange?.("all")}
          >
            {getPortalText("all", language)}
          </button>

          {categories.map((category) => {
            const slug = normalizeCategorySlug(category.slug);
            const config = categoryConfig[slug];

            if (!config) return null;

            return (
              <button
                type="button"
                key={category.id}
                className={type === config.type ? "selected" : ""}
                onClick={() => onTypeChange?.(config.type)}
              >
                {getCategoryTitle(category, language)}
              </button>
            );
          })}
        </div>
      )}

      <div className="update-list">
        {data.loading && (showLoadingSkeleton || filtered.length === 0) ? (
          <div className="update-skeleton-list" aria-label="Loading updates" aria-busy="true">
            {Array.from({ length: 5 }, (_, index) => (
              <div className="update-skeleton-row" key={index} aria-hidden="true">
                <span className="update-skeleton-badge" />
                <span className="update-skeleton-copy">
                  <span className="update-skeleton-title" />
                  <span className="update-skeleton-summary" />
                </span>
                {showDateAndNewBadge && <>
                  <span className="update-skeleton-date" />
                  <span className="update-skeleton-pill" />
                </>}
              </div>
            ))}
          </div>
        ) : filtered.length > 0 ? (
          visibleItems.map((item) => {
            const itemTitle = getItemTitle(item, language);
            const itemDescription = getItemDescription(item, language);
            const itemCategory = getItemCategory(item, language);
            const hasRevisedDeadline = isJobDeadlineRevised(item);
            const applicationDeadline =
              (!showDateAndNewBadge || showJobDeadlines) &&
              item.type === "job" &&
              (!showExtendedJobDeadlinesOnly || hasRevisedDeadline)
                ? getJobApplicationDeadline(item)
                : "";
            const deadlineStatus = applicationDeadline
              ? getJobDeadlineStatus(applicationDeadline)
              : "";
            const deadlineRevised =
              applicationDeadline && isJobDeadlineRevised(item);

            return (
              <Link
                className={`update-row${paginate ? " related-job-row" : ""}${applicationDeadline ? " update-row-has-deadline" : ""}${showDateAndNewBadge && item.type !== "job" ? " update-row-no-published-date" : ""}`}
                key={item.id}
                href={getPostHref(item)}
              >
                <CategoryBadge category={getCategorySlugForType(item.type)} label={itemCategory} />

                <span className="update-title">
                  {searchAllFields && query
                    ? renderSearchHighlight(itemTitle, query)
                    : itemTitle}
                  {itemDescription && (
                    <small>
                      {searchAllFields && query
                        ? renderSearchHighlight(itemDescription, query)
                        : itemDescription}
                    </small>
                  )}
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
                ) : showDateAndNewBadge ? (
                  <>
                    {item.type === "job" && (
                      <time>
                        {item.date
                          ? new Date(`${item.date}T12:00:00`).toLocaleDateString(
                              dateLocale,
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              },
                            )
                          : getPortalText("new", language)}
                      </time>
                    )}
                    {showNewBadge && <span className="new-pill">
                      {getPortalText("new", language)}
                    </span>}
                  </>
                ) : null}
              </Link>
            );
          })
        ) : (
          <PortalEmptyState title={getPortalText("emptyUpdates", language)} description={language === "en" ? "Fresh announcements and updates will appear here." : language === "mr" ? "नवीन घोषणा आणि अपडेट्स येथे दिसतील." : "नई घोषणाएँ और अपडेट यहाँ दिखाई देंगे।"} icon="✦" />
        )}
      </div>

      {(paginate || (homePagination && filtered.length > 15)) && (
        <div className="updates-admin-pagination admin-table-footer">
          <span>
            Showing {firstItem.toLocaleString("en-IN")}–{lastItem.toLocaleString("en-IN")} of {formatCompactCount(filtered.length)}
          </span>
          <div className="admin-pagination">
            {!homePagination && <label>
              Rows
              <select value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))} aria-label="Rows per page">
                {[10, 15, 25, 50].map((size) => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </label>}
            <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
            <span>Page {page} of {pageCount}</span>
            <button type="button" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next</button>
          </div>
        </div>
      )}
    </section>
  );
}
