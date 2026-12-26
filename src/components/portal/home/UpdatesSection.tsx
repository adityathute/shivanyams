/*
 * File Location: shivanyams/src/components/portal/home/UpdatesSection.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 4348a5bcfc03635f1b108f625c6b702bb824552d
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Clean. Removed duplicate job-deadline extraction, status and date-format helpers; now reuses shared ../utils/job-deadline utilities. Reuses shared revision history and active badge logic. Uses shared PortalEmptyState and CategoryBadge; legacy CSS migration remains separately tracked in stylesheet inventory. Tool post rows pass the registered tool key to the shared badge/ToolIcon renderer; home, search and updates reuse this path. Extended deadline badges expire using the revised India deadline; historical dates retained. Empty-state title/description now distinguish search results from an empty feed using shared translations. Existing PortalEmptyState, CategoryBadge, Link and ArrowRightIcon retained; no new UI or CSS selectors. Browser/build verification pending. Availability-based filters include search, homepage and explicitly opted-in listings; count matching posts before pagination/selected type and reset unavailable selection. Existing UI unchanged; no new CSS. Browser/build pending. Shared post-display helpers retain original page-specific fallback behavior; no UI/CSS changes. Local verification pending. Shared post presentation helper; existing date and route policy retained; local regression pending. Listing optimization D: parse dates once per filtered item, preserve stable ordering and existing query policies. Local verification pending.
 */
"use client";

import "./../../../styles/legacy/components/portal/home/UpdatesSection.css";
import Link from "next/link";
import { ArrowRightIcon, Select } from "shivanya-ui";

import { useEffect, useMemo, useState } from "react";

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

import type { ItemType, Item, ApiPost } from "../data/portal-data";
import { usePortalData, mapPost } from "../data/portal-data";
import { getPublicPostHref } from "../../../lib/post-presentation";
import { authenticatedFetch } from "../../../lib/authenticated-fetch";
import { getUpdateItemCategory as getItemCategory, getUpdateItemTitle as getItemTitle, getUpdateItemDescription as getItemDescription } from "../utils/post-display";
import { PortalEmptyState } from "../category/PortalEmptyState";
import { getJobApplicationDeadline, getJobDeadlineStatus, formatJobApplicationDeadline, isJobDeadlineRevised, getJobListingBadge, getWorkflowListingDate } from "../utils/job-deadline";
import { WorkflowListingDateBadge } from "../utils/WorkflowListingDate";
import { formatCompactCount, createPostSearchMatcher, sortPostsByDate } from "../search/search-utils";
import { paginateLatestUpdates, sortLatestUpdates, sortUpdatesByMode, isUpdateSortMode, isNewlyPublished, UPDATE_SORT_STORAGE_KEY, type UpdateSortMode } from "../utils/latest-updates-sort";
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
  showSort?: boolean;
  excludedTypes?: readonly ItemType[];
  hideEmptyCategories?: boolean;
  searchAllFields?: boolean;
  serverSearch?: boolean;
  showJobDeadlines?: boolean;
  showExtendedJobDeadlinesOnly?: boolean;
  showLoadingSkeleton?: boolean;
};

interface CategoryApiResponse {
  results?: Category[];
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

export function UpdatesSection({
  type = "all",
  title,
  query = "",
  language = "mr",
  onTypeChange,
  showFilters = true,
  showDateAndNewBadge = true,
  showNewBadge = true,
  limit = 20,
  showViewAll = true,
  viewAllHref = "/updates",
  paginate = false,
  homePagination = false,
  showSort = false,
  excludedTypes,
  hideEmptyCategories = false,
  searchAllFields = false,
  serverSearch = false,
  showJobDeadlines = false,
  showExtendedJobDeadlinesOnly = false,
  showLoadingSkeleton = false,
}: Props) {
  const { data } = usePortalData();

  const [categories, setCategories] = useState<Category[]>(STATIC_PORTAL_CATEGORIES.filter((category) => isPortalCategoryEnabled(category.slug)));
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(homePagination ? 50 : 15);

  const searchKey = JSON.stringify([query, type, page, pageSize]);
  const [remote, setRemote] = useState<{ key: string; items: Item[]; count: number; counts: Record<string, number>; error: boolean } | null>(null);
  const currentRemote = remote?.key === searchKey ? remote : null;
  const remoteLoading = serverSearch && !currentRemote;
  useEffect(() => {
    if (!serverSearch) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ q: query, page: String(page), page_size: String(pageSize) });
    if (type !== "all") params.set("category", getCategorySlugForType(type));
    void fetch(getPortalApiUrl("search/results/") + "?" + params, {
      signal: controller.signal, credentials: "omit", cache: "no-store",
    }).then(async response => {
      if (!response.ok) throw new Error("Search request failed");
      const payload = await response.json() as { results: ApiPost[]; count: number; category_counts: Record<string, number> };
      const items = payload.results.flatMap(post => {
        const slug = post.category?.slug;
        const config = slug ? categoryConfig[normalizeCategorySlug(slug)] : undefined;
        return config && slug && isPortalCategoryEnabled(slug) ? [mapPost(post, config.type, false)] : [];
      });
      if (!controller.signal.aborted) setRemote({ key: searchKey, items, count: payload.count, counts: payload.category_counts, error: false });
    }).catch(() => {
      if (!controller.signal.aborted) setRemote({ key: searchKey, items: [], count: 0, counts: {}, error: true });
    });
    return () => controller.abort();
  }, [serverSearch, searchKey, query, type, page, pageSize]);

  const [sortMode, setSortMode] = useState<UpdateSortMode>("published");
  const [publicationNow, setPublicationNow] = useState(0);
  useEffect(() => {
    if (!showSort) return;
    const refreshTime = () => setPublicationNow(Date.now());
    const initial = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(UPDATE_SORT_STORAGE_KEY);
        if (isUpdateSortMode(saved)) setSortMode(saved);
      } catch { /* Storage is optional. */ }
      refreshTime();
    }, 0);
    const interval = window.setInterval(refreshTime, 60_000);
    return () => { window.clearTimeout(initial); window.clearInterval(interval); };
  }, [showSort]);
  const sortLabels = {
    en: { published: "Latest Published", updated: "Recently Updated", dates: "Important Dates", popular: "Most Viewed", label: "Sort updates" },
    mr: { published: "नवीन प्रकाशित", updated: "नुकतेच अद्ययावत", dates: "महत्त्वाच्या तारखा", popular: "सर्वाधिक पाहिलेले", label: "अपडेट क्रम" },
    hi: { published: "नवीन प्रकाशित", updated: "हाल ही में अपडेट", dates: "महत्वपूर्ण तिथियां", popular: "सबसे ज्यादा देखे गए", label: "अपडेट क्रम" },
  }[language];
  const sectionTitle = title ?? getPortalText("updatesTitle", language);
  const isSearching = searchAllFields || query.trim().length > 0;

  // Load actual categories from Django API
  useEffect(() => {
    const controller = new AbortController();
    const cacheKey = "shivanyams-portal-categories";

    // Show the last successful category list immediately, before revalidating.
    try {
      const cached = window.sessionStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as Category[];
        if (Array.isArray(parsed) && parsed.length) queueMicrotask(() => { if (!controller.signal.aborted) setCategories(parsed); });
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

        if (controller.signal.aborted) return;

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
          console.warn("Category API unavailable; using cached or local categories.", error);
        }
      }
    }

    fetchCategories();

    return () => controller.abort();
  }, []);

  // Count matching posts before the selected category and pagination are applied.
  const matchingItems = useMemo(() => {
    if (serverSearch) return currentRemote?.items ?? [];
    const term = query.trim().toLocaleLowerCase();
    const matchesAllFields = searchAllFields ? createPostSearchMatcher(query) : null;

    return data.items.filter((item) => {
      if (excludedTypes?.includes(item.type)) return false;
      // Homepage only: hide closed applications and completed exam schedules.
      // Match existing badge semantics without excluding result statuses.
      if (homePagination && (!showSort || sortMode === "dates")) {
        if (item.type === "job" && getJobListingBadge(item, language)?.kind === "closed") return false;
        if ((item.type === "exam" || item.type === "examination" || item.type === "admit") &&
            getWorkflowListingDate(item, language)?.status === "expired") return false;
      }
      if (!isPortalCategoryEnabled(getCategorySlugForType(item.type))) return false;
      if (matchesAllFields) return matchesAllFields(item);
      if (!term) return true;

      return [getItemTitle(item, language), getItemDescription(item, language), getItemCategory(item, language)]
        .some((value) => value.toLocaleLowerCase().includes(term));
    });
  }, [data.items, query, language, searchAllFields, excludedTypes, homePagination, showSort, sortMode, serverSearch, currentRemote]);

  const filterCounts = useMemo(() => {
    const byType = new Map<ItemType, number>();
    if (serverSearch) {
      for (const [slug, count] of Object.entries(currentRemote?.counts ?? {})) {
        const config = categoryConfig[normalizeCategorySlug(slug)];
        if (config && isPortalCategoryEnabled(slug)) byType.set(config.type, count);
      }
      return { all: [...byType.values()].reduce((a, b) => a + b, 0), byType };
    }
    for (const item of matchingItems) {
      byType.set(item.type, (byType.get(item.type) ?? 0) + 1);
    }
    return { all: matchingItems.length, byType };
  }, [matchingItems, serverSearch, currentRemote]);

  const restrictCategories = searchAllFields || homePagination || hideEmptyCategories;
  const visibleCategories = categories.filter((category) => {
    const slug = normalizeCategorySlug(category.slug);
    const config = categoryConfig[slug];
    return Boolean(config && !excludedTypes?.includes(config.type) && (!restrictCategories ||
      (isPortalCategoryEnabled(slug) && (filterCounts.byType.get(config.type) ?? 0) > 0)));
  });
  const activeType = !serverSearch && restrictCategories && !data.loading && type !== "all" &&
    !visibleCategories.some(category => categoryConfig[normalizeCategorySlug(category.slug)]?.type === type)
    ? "all" : type;

  useEffect(() => {
    if (activeType !== type) onTypeChange?.("all");
  }, [activeType, type, onTypeChange]);

  const filtered = useMemo(() => {
    const selected = matchingItems.filter(item => activeType === "all" || item.type === activeType);
    const sorted = showSort ? sortUpdatesByMode(selected, sortMode, activeType === "all") : homePagination ? sortLatestUpdates(selected, activeType === "all") : sortPostsByDate(selected);
    return limit == null ? sorted : sorted.slice(0, limit);
  }, [matchingItems, activeType, limit, homePagination, showSort, sortMode]);

  const total = serverSearch ? currentRemote?.count ?? 0 : filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const visibleItems = serverSearch ? matchingItems : (paginate || homePagination)
    ? paginateLatestUpdates(filtered, page, pageSize)
    : filtered;
  const firstItem = total ? (page - 1) * pageSize + 1 : 0;
  const lastItem = Math.min(page * pageSize, total);
  // When the selected page is full, let the results list grow naturally and
  // place pagination after the final visible post instead of pinning it.
  const paginationFlowsAfterPosts = paginate && visibleItems.length >= pageSize;

  const [previousPageSize, setPreviousPageSize] = useState(() => [pageSize] as const);
  if (previousPageSize[0] !== pageSize) {
    setPreviousPageSize([pageSize]);
    setPage(1);
  }

  const [previousTypeQuery, setPreviousTypeQuery] = useState(() => [activeType, query] as const);
  if (previousTypeQuery[0] !== activeType || previousTypeQuery[1] !== query) {
    setPreviousTypeQuery([activeType, query]);
    setPage(1);
  }

  if (!remoteLoading && page > pageCount) {
    setPage(pageCount);
  }



  const dateLocale =
    language === "en" ? "en-IN" : language === "hi" ? "hi-IN" : "mr-IN";

  return (
    <section className={`updates-panel updates-panel-language-${language}${showDateAndNewBadge || paginate ? "" : " updates-panel-home"}${homePagination && visibleItems.length >= pageSize ? " updates-panel-home-full" : ""}${paginate ? " jobs-updates" : ""}${searchAllFields ? " updates-panel-search-results" : ""}${paginationFlowsAfterPosts ? " updates-panel-pagination-flow" : ""}${showSort ? " updates-panel-sortable" : ""} panelin`} id="updates">
      <div className="section-heading">
        <h2>{sectionTitle}</h2>

        {paginate ? (
          <span className="updates-total-count">
            {formatCompactCount(total)} {language === "mr" ? "पोस्ट" : language === "hi" ? "पोस्ट" : "posts"}
          </span>
        ) : null}

        {showSort && <Select className="updates-sort-select" size="sm" aria-label={sortLabels.label} value={sortMode}
          options={(["published", "dates", "updated", "popular"] as const).map(mode => ({ value: mode, label: sortLabels[mode] }))}
          onChange={event => {
            const value = event.target.value;
            if (!isUpdateSortMode(value)) return;
            setSortMode(value);
            setPage(1);
            try { window.localStorage.setItem(UPDATE_SORT_STORAGE_KEY, value); } catch { /* Storage is optional. */ }
          }}
        />}
        {showViewAll ? (
          <Link className="updates-view-all" href={viewAllHref} prefetch={false}>
            {getPortalText("viewAll", language)}
            <ArrowRightIcon size={15} />
          </Link>
        ) : null}
      </div>

      {showFilters && (!restrictCategories || visibleCategories.length > 0) && (
        <div className="filter-row">
          <button
            type="button"
            className={activeType === "all" ? "selected" : ""}
            onClick={() => onTypeChange?.("all")}
          >
            {(homePagination || paginate || searchAllFields) && <span className="update-filter-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg></span>}
            {getPortalText("all", language)}
            {searchAllFields && <span className="update-filter-count">{formatCompactCount(filterCounts.all)}</span>}
          </button>

          {visibleCategories.map((category) => {
            const slug = normalizeCategorySlug(category.slug);
            const config = categoryConfig[slug];

            if (!config) return null;

            return (
              <button
                type="button"
                key={category.id}
                className={activeType === config.type ? "selected" : ""}
                onClick={() => onTypeChange?.(config.type)}
              >
                {(homePagination || paginate || searchAllFields) && <span className="update-filter-icon" aria-hidden="true">{config.icon}</span>}
                {getCategoryTitle(category, language)}
                {searchAllFields && <span className="update-filter-count">{formatCompactCount(filterCounts.byType.get(config.type) ?? 0)}</span>}
              </button>
            );
          })}
        </div>
      )}

      <div className="update-list">
        {(serverSearch ? remoteLoading : data.loading && (showLoadingSkeleton || filtered.length === 0)) ? (
          <div className="update-skeleton-list" aria-label="Loading updates" aria-busy="true">
            {Array.from({ length: homePagination ? 10 : 5 }, (_, index) => (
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
        ) : currentRemote?.error && serverSearch ? (
          <p role="alert">{language === "mr" ? "शोध लोड झाला नाही. पुन्हा प्रयत्न करा." : language === "hi" ? "खोज लोड नहीं हुई। फिर प्रयास करें।" : "Search could not load. Please try again."}</p>
        ) : visibleItems.length > 0 ? (
          visibleItems.map((item) => {
            const itemTitle = getItemTitle(item, language);
            const itemDescription = getItemDescription(item, language);
            const itemCategory = getItemCategory(item, language);
            const workflowDate = getWorkflowListingDate(item, language);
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
            const jobBadge = applicationDeadline ? getJobListingBadge(item, language) : null;

            return (
              <Link
                prefetch={false}
                className={`update-row${applicationDeadline || workflowDate ? " update-row-has-deadline" : ""}${workflowDate ? " update-row-workflow-date" : ""}${workflowDate && (item.type === "examination" || item.type === "exam") ? " update-row-exam-application" : ""}${workflowDate && item.type === "admit" ? " update-row-admit-schedule" : ""}${showDateAndNewBadge && item.type !== "job" && !workflowDate ? " update-row-no-published-date" : ""}`}
                key={item.id}
                href={getPublicPostHref(item, "updates")}
              >
                <CategoryBadge category={getCategorySlugForType(item.type)} label={itemCategory} toolKey={item.tool_details?.tool_key ?? null} />

                <span className="update-title">
                  {searchAllFields && query
                    ? renderSearchHighlight(itemTitle, query)
                    : itemTitle}
                  {showSort && showNewBadge && isNewlyPublished(item, publicationNow) && <span className="updates-fresh-badge">{getPortalText("new", language)}</span>}
                  {itemDescription && (
                    <small>
                      {searchAllFields && query
                        ? renderSearchHighlight(itemDescription, query)
                        : itemDescription}
                    </small>
                  )}
                </span>

                {workflowDate ? <WorkflowListingDateBadge value={workflowDate} /> : applicationDeadline ? (
                  <span className="update-deadline-group">
                    {jobBadge && (
                      <span className={`update-deadline-extended update-job-badge-${jobBadge.kind}`}>
                        {jobBadge.label}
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
          <PortalEmptyState title={getPortalText(isSearching ? "emptyUpdates" : "noUpdatesYet", language)} description={getPortalText(isSearching ? "emptyUpdatesDescription" : "noUpdatesYetDescription", language)} icon="✦" />
        )}
      </div>

      {(paginate || (homePagination && filtered.length > pageSize)) && (
        <div className="updates-admin-pagination admin-table-footer">
          <span>
            Showing {firstItem.toLocaleString("en-IN")}–{lastItem.toLocaleString("en-IN")} of {formatCompactCount(total)}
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
            <button type="button" disabled={remoteLoading || page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next</button>
          </div>
        </div>
      )}
    </section>
  );
}
