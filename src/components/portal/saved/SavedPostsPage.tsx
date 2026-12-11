/*
 * File Location: shivanyams/src/components/portal/saved/SavedPostsPage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: efc9dd86f429151288cfad39ea863e18c592901c
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pendingup Pending
 * Cleanup Info: Saved filters derive from saved items; shared PortalEmptyState handles guest and empty feed with sidebar BookmarkIcon and unchanged LoginIcon/action. Existing CategoryBadge, Link, filters, deadlines, auth and pagination retained. Four loading rows share the available panel height on desktop/mobile; no additional UI components or dependencies. Browser/build and full legacy audit pending. Saved data revalidates in place on revision/focus/save notifications; only initial account loads show skeletons. No new UI/CSS. Runtime pending. Shared post presentation helper; existing date and route policy retained; local regression pending.
 */
"use client";

import "./../../../styles/legacy/components/portal/saved/SavedPostsPage.css";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { getPublicPostHref } from "../../../lib/post-presentation";
import { useAuth } from "shivanya-auth";
import { BookmarkIcon, LoginIcon } from "shivanya-ui";
import { PortalEmptyState } from "../category/PortalEmptyState";

import {
  categoryConfig,
  CategoryBadge,
  getCategorySlugForType,
  getCategoryTitle,
  getLocalizedCategoryLabel,
  getPortalApiUrl,
  normalizeCategorySlug,
  STATIC_PORTAL_CATEGORIES,
  type Language,
} from "../category/CategoryGrid";
import {
  mapPost,
  usePortalData,
  type ApiPost,
  type Item,
  type ItemType,
} from "../data/portal-data";
import { formatJobApplicationDeadline, getJobApplicationDeadline, getJobDeadlineStatus, getJobListingBadge, getWorkflowListingDate } from "../utils/job-deadline";
import { WorkflowListingDateBadge } from "../utils/WorkflowListingDate";
import { usePortalLanguage } from "../context/PortalLanguageContext";
import { usePortalAuth } from "../context/PortalAuthContext";
import { authenticatedFetch, subscribePortalDataChanges } from "../../../lib/authenticated-fetch";
import { isPortalCategoryEnabled } from "../../../features/category-access";



const copy: Record<
  Language,
  {
    eyebrow: string;
    title: string;
    description: string;
    all: string;
    empty: string;
    emptyDescription: string;
    emptyFiltered: string;
    loading: string;
    loginTitle: string;
    loginDescription: string;
    login: string;
    posts: string;
  }
> = {
  en: {
    eyebrow: "YOUR PERSONAL COLLECTION",
    title: "Saved posts",
    description: "Keep important jobs, schemes and updates in one place.",
    all: "All",
    empty: "You have not saved any posts yet.",
    emptyDescription: "Posts you save will appear here for easy access.",
    emptyFiltered: "There are no saved posts in this category.",
    loading: "Loading your saved posts...",
    loginTitle: "Sign in to view your saved posts",
    loginDescription: "Your saved posts are available whenever you sign in to your account.",
    login: "Login",
    posts: "saved posts",
  },
  mr: {
    eyebrow: "तुमचा वैयक्तिक संग्रह",
    title: "जतन केलेल्या पोस्ट",
    description: "महत्त्वाच्या नोकऱ्या, योजना आणि अपडेट्स एकाच ठिकाणी ठेवा.",
    all: "सर्व",
    empty: "तुम्ही अजून कोणतीही पोस्ट जतन केलेली नाही.",
    emptyDescription: "तुम्ही जतन केलेल्या पोस्ट येथे दिसतील.",
    emptyFiltered: "या विभागात जतन केलेल्या पोस्ट नाहीत.",
    loading: "जतन केलेल्या पोस्ट लोड होत आहेत...",
    loginTitle: "जतन केलेल्या पोस्ट पाहण्यासाठी लॉगिन करा",
    loginDescription: "लॉगिन केल्यानंतर तुमच्या जतन केलेल्या पोस्ट येथे उपलब्ध असतील.",
    login: "लॉगिन",
    posts: "जतन केलेल्या पोस्ट",
  },
  hi: {
    eyebrow: "आपका निजी संग्रह",
    title: "सहेजी गई पोस्ट",
    description: "महत्वपूर्ण नौकरियाँ, योजनाएँ और अपडेट एक जगह रखें।",
    all: "सभी",
    empty: "आपने अभी तक कोई पोस्ट सेव नहीं की है।",
    emptyDescription: "आपकी सहेजी गई पोस्ट यहाँ दिखाई देंगी।",
    emptyFiltered: "इस श्रेणी में कोई सेव की गई पोस्ट नहीं है।",
    loading: "आपकी सेव की गई पोस्ट लोड हो रही हैं...",
    loginTitle: "सेव की गई पोस्ट देखने के लिए लॉगिन करें",
    loginDescription: "लॉगिन करने के बाद आपकी सेव की गई पोस्ट यहाँ उपलब्ध रहेंगी।",
    login: "लॉगिन",
    posts: "सेव की गई पोस्ट",
  },
};


function getLocalized(
  language: Language,
  values: { en?: string; mr?: string; hi?: string },
) {
  return (
    values[language]?.trim() ||
    values.en?.trim() ||
    values.mr?.trim() ||
    values.hi?.trim() ||
    ""
  );
}

export function SavedPostsPage() {
  const { user, loading: authLoading } = useAuth();
  const { revision } = usePortalData();
  const owner = String(user?.id ?? "");
  const loadedOwnerRef = useRef<string | null>(null);
  const { openLogin } = usePortalAuth();
  const { language } = usePortalLanguage();
  const text = copy[language];

  const [items, setItems] = useState<Item[]>([]);
  const [selectedType, setSelectedType] = useState<ItemType | "all">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const loadSavedPosts = useCallback(async (signal?: AbortSignal) => {
    if (!owner) {
      loadedOwnerRef.current = null;
      setItems([]);
      setLoading(false);
      return;
    }

    if (loadedOwnerRef.current !== owner) {
      setItems([]);
      setLoading(true);
    }
    setError("");

    try {
      const response = await authenticatedFetch(
        getPortalApiUrl("saved-posts/"),
        { cache: "no-store", signal },
      );

      if (!response.ok) {
        throw new Error(`Saved posts request failed (${response.status}).`);
      }

      const payload: ApiPost[] | { results?: ApiPost[] } =
        await response.json();
      const posts = Array.isArray(payload) ? payload : payload.results ?? [];

      const savedItems = posts.flatMap((post) => {
        const slug = normalizeCategorySlug(post.category?.slug || "");
        const config = categoryConfig[slug];
        if (!config || !isPortalCategoryEnabled(slug)) return [];
        return [mapPost(post, config.type)];
      });

      if (!signal?.aborted) {
        loadedOwnerRef.current = owner;
        setItems((current) => JSON.stringify(current) === JSON.stringify(savedItems) ? current : savedItems);
      }
    } catch (loadError) {
      if (signal?.aborted) return;
      loadedOwnerRef.current = owner;
      console.error("Saved posts loading failed:", loadError);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load saved posts.",
      );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [owner]);

  useEffect(() => {
    const controller = new AbortController();
    if (authLoading) return () => controller.abort();

    let inFlight = false;
    let pending = false;
    const refresh = async () => {
      if (controller.signal.aborted) return;
      if (inFlight) { pending = true; return; }
      inFlight = true;
      try { await loadSavedPosts(controller.signal); }
      finally {
        inFlight = false;
        if (pending) { pending = false; void refresh(); }
      }
    };
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    queueMicrotask(() => { void refresh(); });
    const unsubscribe = subscribePortalDataChanges(onVisible);
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      controller.abort(); unsubscribe();
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [authLoading, loadSavedPosts, revision]);


  const availableCategories = STATIC_PORTAL_CATEGORIES.flatMap(category => {
    const config = categoryConfig[category.slug];
    if (!config || !isPortalCategoryEnabled(category.slug)) return [];
    const count = items.filter(item => item.type === config.type).length;
    return count > 0 ? [{ category, config, count }] : [];
  });
  const activeType = selectedType !== "all" && !availableCategories.some(({ config }) => config.type === selectedType)
    ? "all" : selectedType;
  if (!loading && !authLoading && activeType !== selectedType) {
    setSelectedType("all");
    setPage(1);
  }

  const filteredItems = useMemo(
    () => (activeType === "all" ? items : items.filter((item) => item.type === activeType))
      .slice()
      .sort((a, b) => new Date(b.date || "").getTime() - new Date(a.date || "").getTime()),
    [items, activeType],
  );
  const showPagination = filteredItems.length > 15;
  const effectivePageSize = showPagination ? pageSize : 15;
  const pageCount = Math.max(1, Math.ceil(filteredItems.length / effectivePageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleItems = filteredItems.slice((currentPage - 1) * effectivePageSize, currentPage * effectivePageSize);
  const firstItem = filteredItems.length ? (currentPage - 1) * effectivePageSize + 1 : 0;
  const lastItem = Math.min(currentPage * effectivePageSize, filteredItems.length);

  const [previousSelectedTypePageSize, setPreviousSelectedTypePageSize] = useState(() => [selectedType, pageSize] as const);
  if (previousSelectedTypePageSize[0] !== selectedType || previousSelectedTypePageSize[1] !== pageSize) {
    setPreviousSelectedTypePageSize([selectedType, pageSize]);
    setPage(1);
  }
  if (page > pageCount) {
    setPage(pageCount);
  }

  if (authLoading || (user && loading)) {
    return (
      <div className="saved-page saved-posts-page unified-post-listing">
        <header className="saved-page-heading">
          <span className="saved-eyebrow">{text.eyebrow}</span>
          <h1>{text.title}</h1>
          <p>{text.description}</p>
        </header>

        <section className="saved-panel" aria-label={text.loading} aria-busy="true">
          <div className="saved-section-heading">
            <span className="related-post-skeleton-title" style={{ width: 112, height: 16 }} />
            <span className="related-post-skeleton-summary" style={{ width: 76, height: 10 }} />
          </div>
          <div className="saved-category-tabs" aria-hidden="true">
            {[72, 88, 94, 82, 76].map((width, index) => (
              <span
                key={index}
                className="related-post-skeleton-badge"
                style={{ width, height: 28, borderRadius: 18 }}
              />
            ))}
          </div>
          <div className="saved-post-list update-list related-post-skeleton-list" aria-hidden="true">
            {Array.from({ length: 4 }, (_, index) => (
              <div className="related-post-skeleton-row" key={index}>
                <span className="related-post-skeleton-badge" />
                <span className="related-post-skeleton-copy">
                  <span className="related-post-skeleton-title" />
                  <span className="related-post-skeleton-summary" />
                </span>
                <span className="related-post-skeleton-date" />
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="saved-page saved-posts-page unified-post-listing">
        <header className="saved-page-heading">
          <span className="saved-eyebrow">{text.eyebrow}</span>
          <h1>{text.title}</h1>
          <p>{text.description}</p>
        </header>
        <section className="saved-panel">
          <PortalEmptyState title={text.loginTitle} description={text.loginDescription} icon={<BookmarkIcon size={24} />}>
            <button type="button" className="shivanya-user-dropdown-item saved-login-action" onClick={() => openLogin()}>
              <span className="shivanya-user-dropdown-item-icon profile"><LoginIcon size="sm" /></span>
              <span>{text.login}</span>
            </button>
          </PortalEmptyState>
        </section>
      </div>
    );
  }

  return (
    <div className="saved-page saved-posts-page unified-post-listing">
      <header className="saved-page-heading">
        <span className="saved-eyebrow">{text.eyebrow}</span>
        <h1>{text.title}</h1>
        <p>{text.description}</p>
      </header>

      <section className="saved-panel">
        <div className="saved-section-heading">
          <h2>{text.title}</h2>
          <span>{items.length} {text.posts}</span>
        </div>

        {availableCategories.length > 0 && <div className="saved-category-tabs" aria-label="Filter saved posts by category">
          <button
            type="button"
            className={activeType === "all" ? "selected" : ""}
            onClick={() => setSelectedType("all")}
          >
            <span className="update-filter-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg></span>
            {text.all}
            <span>{items.length}</span>
          </button>
          {availableCategories.map(({ category, config, count }) => {

            return (
              <button
                type="button"
                key={category.id}
                className={activeType === config.type ? "selected" : ""}
                onClick={() => setSelectedType(config.type)}
              >
                <span className="update-filter-icon" aria-hidden="true">{config.icon}</span>
                {getCategoryTitle(category, language)}
                <span>{count}</span>
              </button>
            );
          })}
        </div>}

        {error && <p className="saved-error" role="alert">{error}</p>}

        <div className="saved-post-list update-list">
          {visibleItems.length > 0 ? (
            visibleItems.map((item) => {
              const title = getLocalized(language, {
                en: item.title_en,
                mr: item.title_mr,
                hi: item.title_hi,
              }) || item.title;
              const summary = getLocalized(language, {
                en: item.summary_en,
                mr: item.summary_mr,
                hi: item.summary_hi,
              }) || item.description;
              const category = getLocalizedCategoryLabel(item, language);
              const applicationDeadline = item.type === "job"
                ? getJobApplicationDeadline(item)
                : "";
              const deadlineStatus = applicationDeadline
                ? getJobDeadlineStatus(applicationDeadline)
                : "";
              const jobBadge = applicationDeadline ? getJobListingBadge(item, language) : null;
              const workflowDate = getWorkflowListingDate(item, language);

              return (
                <Link className={`update-row${applicationDeadline || workflowDate ? " update-row-has-deadline" : ""}${workflowDate ? " update-row-workflow-date" : ""}${workflowDate && (item.type === "exam" || item.type === "examination") ? " update-row-exam-application" : ""}${workflowDate && item.type === "admit" ? " update-row-admit-schedule" : ""}`} href={getPublicPostHref(item, "saved")} key={item.id}>
                  <CategoryBadge
                    category={getCategorySlugForType(item.type)}
                    label={category || item.category}
                    toolKey={item.tool_details?.tool_key ?? null}
                  />
                  <span className="update-title">
                      {title}
                      {summary && <small>{summary}</small>}
                  </span>
                  {workflowDate ? <WorkflowListingDateBadge value={workflowDate} /> : applicationDeadline ? (
                    <span className="update-deadline-group">
                      {jobBadge && (
                        <span className={`update-deadline-extended update-job-badge-${jobBadge.kind}`}>{jobBadge.label}</span>
                      )}
                      <time className={`update-application-deadline deadline-${deadlineStatus}`}>
                        {formatJobApplicationDeadline(applicationDeadline)}
                      </time>
                    </span>
                  ) : null}
                </Link>
              );
            })
          ) : (
            <PortalEmptyState title={items.length === 0 ? text.empty : text.emptyFiltered} description={items.length === 0 ? text.emptyDescription : undefined} icon={<BookmarkIcon size={24} />} />
          )}
        </div>

        {showPagination ? (
          <div className="updates-admin-pagination admin-table-footer saved-pagination">
            <span>
              Showing {firstItem.toLocaleString("en-IN")}–{lastItem.toLocaleString("en-IN")} of {filteredItems.length.toLocaleString("en-IN")}
            </span>
            <div className="admin-pagination">
              <label>
                Rows
                <select value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))} aria-label="Rows per page">
                  {[10, 15, 25, 50].map((size) => (
                    <option key={size} value={size}>{size}</option>
                  ))}
                </select>
              </label>
              <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
              <span>Page {page} of {pageCount}</span>
              <button type="button" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next</button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
