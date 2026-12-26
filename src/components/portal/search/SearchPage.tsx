/* File Location: shivanyams/src/components/portal/search/SearchPage.tsx
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: 4348a5bcfc03635f1b108f625c6b702bb824552d
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Reuse enabled-item list and compiled search predicate; deduplicate suggestions by normalized key without changing ranking. UI/SDK/CSS: 0. Local verification pending.
 */
"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { UpdatesSection } from "../home/UpdatesSection";
import type { ItemType } from "../data/portal-data";
import { usePortalLanguage } from "../context/PortalLanguageContext";
import { getPortalApiUrl } from "../category/CategoryGrid";
import { authenticatedFetch } from "../../../lib/authenticated-fetch";
import "../../../styles/legacy/components/portal/saved/SavedPostsPage.css";
import "./SearchPage.css";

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

export function SearchPage() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q")?.trim() || "";
  const { language } = usePortalLanguage();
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
        </div>
      ) : (
        <div className="search-query-summary search-query-empty">
          <strong>{text.all}</strong>
          <span>{text.description}</span>
        </div>
      )}

<UpdatesSection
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
        serverSearch
        searchAllFields
        showJobDeadlines
        showLoadingSkeleton
      />
    </div>
  );
}
