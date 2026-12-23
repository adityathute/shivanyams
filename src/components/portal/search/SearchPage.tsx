/* File Location: shivanyams/src/components/portal/search/SearchPage.tsx
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: 4348a5bcfc03635f1b108f625c6b702bb824552d
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Reuse enabled-item list and compiled search predicate; deduplicate suggestions by normalized key without changing ranking. UI/SDK/CSS: 0. Local verification pending.
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { UpdatesSection } from "../home/UpdatesSection";
import type { Item, ItemType } from "../data/portal-data";
import { usePortalData } from "../data/portal-data";
import { usePortalLanguage } from "../context/PortalLanguageContext";
import { getPortalApiUrl } from "../category/CategoryGrid";
import { authenticatedFetch } from "../../../lib/authenticated-fetch";
import { formatCompactCount, getSearchablePostText, createPostSearchMatcher, normalizeSearchText } from "./search-utils";
import { isPortalCategoryEnabled, getPortalCategoryForType } from "../../../features/category-access";
import "../../../styles/legacy/components/portal/saved/SavedPostsPage.css";
import "./SearchPage.css";
import { usePortalSearchNavigation } from "../../../lib/use-portal-search-navigation";

const copy = {
  en: {
    eyebrow: "SHIVANYAMS • SEARCH",
    title: "Search Results",
    description: "Search across every category and find posts by title, description, content, tags and detailed information.",
    results: "Search Results",
    for: "Results for",
    emptyTitle: "No exact matches found",
    emptyDescription: "Try a related search below, use fewer words, or check the spelling.",
    related: "Related searches",
    all: "Search all posts",
    loading: "Loading searchable posts…",
    incomplete: "Some posts could not be loaded. Search results may be incomplete.",
  },
  mr: {
    eyebrow: "SHIVANYAMS • शोध",
    title: "शोध परिणाम",
    description: "शीर्षक, वर्णन, संपूर्ण मजकूर, टॅग आणि इतर तपशीलांमध्ये सर्व श्रेणींमधील पोस्ट शोधा.",
    results: "शोध परिणाम",
    for: "यासाठी परिणाम",
    emptyTitle: "अचूक परिणाम सापडले नाहीत",
    emptyDescription: "खालील संबंधित शोध वापरून पहा, कमी शब्द टाका किंवा स्पेलिंग तपासा.",
    related: "संबंधित शोध",
    all: "सर्व पोस्ट शोधा",
    loading: "शोधासाठी पोस्ट लोड होत आहेत…",
    incomplete: "काही पोस्ट लोड होऊ शकल्या नाहीत. शोध परिणाम अपूर्ण असू शकतात.",
  },
  hi: {
    eyebrow: "SHIVANYAMS • खोज",
    title: "खोज परिणाम",
    description: "शीर्षक, विवरण, पूरी सामग्री, टैग और अन्य जानकारी में सभी श्रेणियों की पोस्ट खोजें।",
    results: "खोज परिणाम",
    for: "इसके परिणाम",
    emptyTitle: "कोई सटीक परिणाम नहीं मिला",
    emptyDescription: "नीचे दिए गए संबंधित खोज आज़माएँ, कम शब्द लिखें या वर्तनी जाँचें।",
    related: "संबंधित खोजें",
    all: "सभी पोस्ट खोजें",
    loading: "खोज के लिए पोस्ट लोड हो रही हैं…",
    incomplete: "कुछ पोस्ट लोड नहीं हो सकीं। खोज परिणाम अधूरे हो सकते हैं।",
  },
};

function getSuggestions(items: Item[], query: string): string[] {
  const normalizedQuery = normalizeSearchText(query);
  const terms = normalizedQuery.split(" ").filter(Boolean);
  const scored = items
    .map((item) => {
      const text = getSearchablePostText(item);
      const score = terms.reduce((total, term) => total + (text.includes(term) ? 1 : 0), 0);
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  const suggestions: string[] = [];
  const seen = new Set<string>();
  const add = (value?: string | null) => {
    const label = value?.trim();
    if (!label) return;
    const normalized = normalizeSearchText(label);
    if (normalized === normalizedQuery || seen.has(normalized)) return;
    seen.add(normalized);
    suggestions.push(label);
  };

  scored.slice(0, 12).forEach(({ item }) => {
    add(item.category_en || item.category_mr || item.category_hi || item.category);
    item.tags?.forEach(add);
    add(item.title_en || item.title_mr || item.title_hi || item.title);
  });

  if (suggestions.length < 6) {
    const popular = new Map<string, number>();
    items.forEach((item) => {
      const category = item.category_en || item.category_mr || item.category_hi || item.category;
      if (category) popular.set(category, (popular.get(category) || 0) + 1);
      item.tags?.forEach((tag) => {
        if (tag?.trim()) popular.set(tag.trim(), (popular.get(tag.trim()) || 0) + 1);
      });
    });
    [...popular.entries()]
      .sort((a, b) => b[1] - a[1])
      .forEach(([value]) => add(value));
  }

  return suggestions.slice(0, 8);
}

export function SearchPage() {
  const searchParams = useSearchParams();
  const { navigateSearch } = usePortalSearchNavigation();
  const query = searchParams.get("q")?.trim() || "";
  const { language } = usePortalLanguage();
  const { data } = usePortalData();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const accountId = user?.id;
  const [activeCategory, setActiveCategory] = useState<ItemType | "all">("all");
  const text = copy[language];

  // Search history belongs to a signed-in account, not anonymous visitors.
  // Wait for session initialization before recording the current search.
  useEffect(() => {
    if (!query || authLoading || !isAuthenticated || accountId == null) return;
    void authenticatedFetch(getPortalApiUrl("search/history/"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
    }).catch(() => {
      // A failed history write must not interrupt public search.
    });
  }, [query, authLoading, isAuthenticated, accountId]);

  const enabledItems = useMemo(
    () => data.items.filter((item) => isPortalCategoryEnabled(getPortalCategoryForType(item.type))),
    [data.items],
  );
  const matchedItems = useMemo(
    () => query ? enabledItems.filter(createPostSearchMatcher(query)) : [],
    [enabledItems, query],
  );
  const searchPending = Boolean(query) && (data.loading || data.searchReady === false) && !data.error;
  const searchIncomplete = Boolean(query) && data.searchReady === false && Boolean(data.error);
  const showNoResults = Boolean(query) && !searchPending && !searchIncomplete && matchedItems.length === 0;
  const suggestions = useMemo(
    () => showNoResults ? getSuggestions(enabledItems, query) : [],
    [enabledItems, query, showNoResults],
  );

  const searchFor = (value: string) => {
    const nextQuery = value.trim();
    if (!nextQuery) return;
    setActiveCategory("all");
    navigateSearch(nextQuery);
  };

  return (
    <div className="saved-page related-saved-page search-results-page search-directory-page unified-post-listing">
      <header className="portal-page-heading saved-page-heading">
        <span className="saved-eyebrow">{text.eyebrow}</span>
        <h1>{text.title}</h1>
        <p>{text.description}</p>
      </header>

      {query ? (
        <div className="search-query-summary">
          <span>{text.for}</span>
          <strong>“{query}”</strong>
          <span className="search-query-count">
            {searchPending || searchIncomplete ? "…" : formatCompactCount(matchedItems.length)} {language === "mr" ? "पोस्ट" : language === "hi" ? "पोस्ट" : "posts"}
          </span>
        </div>
      ) : (
        <div className="search-query-summary search-query-empty">
          <strong>{text.all}</strong>
          <span>{text.description}</span>
        </div>
      )}

      {searchPending && (
        <section className="panelin search-loading-panel" role="status" aria-label={text.loading} aria-busy="true">
          <div className="section-heading"><h2>{text.results}</h2></div>
          <div className="update-skeleton-list" aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => (
              <div className="update-skeleton-row" key={index}>
                <span className="update-skeleton-badge" />
                <span className="update-skeleton-copy">
                  <span className="update-skeleton-title" />
                  <span className="update-skeleton-summary" />
                </span>
                <span className="search-loading-date">
                  <span className="update-skeleton-date" />
                  <span className="update-skeleton-pill" />
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
      {searchIncomplete && <section className="search-related-panel" role="status"><p>{text.incomplete}</p></section>}

      {showNoResults && (
        <section className="search-related-panel" aria-label={text.related}>
          <div>
            <h2>{text.emptyTitle}</h2>
            <p>{text.emptyDescription}</p>
          </div>
          {suggestions.length > 0 && <h3>{text.related}</h3>}
          {suggestions.length > 0 && <div className="search-suggestion-list">
            {suggestions.map((suggestion) => (
              <button type="button" key={suggestion} onClick={() => searchFor(suggestion)}>
                {suggestion}
                <span aria-hidden="true">↗</span>
              </button>
            ))}
          </div>}
        </section>
      )}

      {!showNoResults && !searchPending && (!searchIncomplete || matchedItems.length > 0) && <UpdatesSection
        type={activeCategory}
        title={text.results}
        query={query}
        language={language}
        onTypeChange={setActiveCategory}
        showFilters
        showDateAndNewBadge={false}
        showNewBadge={false}
        limit={null}
        showViewAll={false}
        paginate
        searchAllFields
        showJobDeadlines
        showLoadingSkeleton
      />}
    </div>
  );
}
