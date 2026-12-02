/*
 * File Location: shivanyams/src/components/tools/ToolsPage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 7a89401e8694c07efdea10ca50bbf62b11fae94d
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared CategoryListingHeader (SDK Select) and useCategoryListingFilter provide category-specific localized ordering/filtering. Existing card layout, hero tags, loading, error and empty states retained; runtime verification pending.
 */
"use client";

import "./../../styles/legacy/components/portal/home/UpdatesSection.css";
import "./../../styles/legacy/components/tools/ToolsPage.css";

import { useMemo } from "react";
import { getLocalizedPostSummary, getLocalizedPostTitle, usePortalData, useRefreshPortalDataOnMount } from "../portal/data/portal-data";
import { createPostSlug } from "../portal/post/PortalPostDetail";
import { CategoryBadge, getCategorySlugForType, getLocalizedCategoryLabel } from "../portal/category/CategoryGrid";
import { CategoryListingHeader, useCategoryListingFilter, getCategoryFilterEmptyText } from "../portal/category/CategoryGrid";
import { PortalFooter } from "../portal/layout/footer/PortalFooter";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { ToolsCharacters } from "./ToolsCharacters";
import { UtilityCatalog } from "./UtilityWorkspace";

const pageCopy = {
  en: {
    eyebrow: "SHIVANYAMS • ONLINE TOOLS",
    title1: "Useful Online",
    title2: "Tools & Calculators",
    description:
      "Explore useful online tools, calculators, and digital resources to simplify your everyday tasks.",
    latest: "Latest Tools",
    count: "tools",
    empty: "No tools are currently available.",
    new: "New",
  },
  mr: {
    eyebrow: "SHIVANYAMS • ऑनलाइन टूल्स",
    title1: "उपयुक्त ऑनलाइन",
    title2: "टूल्स आणि कॅल्क्युलेटर",
    description:
      "तुमची दैनंदिन कामे सोपी करण्यासाठी उपयुक्त ऑनलाइन टूल्स, कॅल्क्युलेटर आणि डिजिटल साधने वापरा.",
    latest: "नवीन टूल्स",
    count: "टूल्स",
    empty: "सध्या कोणतेही टूल्स उपलब्ध नाहीत.",
    new: "नवीन",
  },
  hi: {
    eyebrow: "SHIVANYAMS • ऑनलाइन टूल्स",
    title1: "उपयोगी ऑनलाइन",
    title2: "टूल्स और कैलकुलेटर",
    description:
      "अपने दैनिक कार्यों को आसान बनाने के लिए उपयोगी ऑनलाइन टूल्स, कैलकुलेटर और डिजिटल संसाधनों का उपयोग करें।",
    latest: "नए टूल्स",
    count: "टूल्स",
    empty: "अभी कोई टूल उपलब्ध नहीं है।",
    new: "नया",
  },
};

export function ToolsPage() {
  useRefreshPortalDataOnMount();
  const { data } = usePortalData();
  const { language } = usePortalLanguage();

  const copy = pageCopy[language] ?? pageCopy.mr;

  const tools = useMemo(
    () =>
      data.items
        .filter((item) => String(item.type) === "tool")
        .sort(
          (a, b) =>
            new Date(b.date || "").getTime() -
            new Date(a.date || "").getTime(),
        ),
    [data.items],
  );

  const { filter, setFilter, visiblePosts } = useCategoryListingFilter(tools);

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    tools.forEach((item) => {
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
  }, [tools]);


  return (
    <>
      <div className="tools-page">
        <main>
          <section className="tools-hero">
            <div className="tools-hero-content">
              <span className="tools-eyebrow">
                {copy.eyebrow}
              </span>

              <h1>
                {copy.title1}
                <br />
                <span>{copy.title2}</span>
              </h1>

              <p>{copy.description}</p>

              {popularTags.length > 0 ? (
                <div className="tools-popular-tags portal-post-taxonomy" aria-label="Popular tool tags">
                  {popularTags.map((tag) => (
                    <a className="portal-custom-tag" href={`/tags/${createPostSlug(tag)}`} key={tag}>{tag}</a>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="tools-hero-visual" aria-hidden="true">
              <ToolsCharacters />
            </div>

          </section>

          <UtilityCatalog />
          <section className="tools-updates panel" id="updates">
            <CategoryListingHeader
              title={copy.latest}
              count={visiblePosts.length}
              countLabel={copy.count}
              type="tool"
              language={language}
              filter={filter}
              onChange={setFilter}
            />

            <div className="update-list">
              {data.loading ? (
                <div className="update-skeleton-list" aria-label="Loading tools" aria-busy="true">
                  {Array.from({ length: 2 }, (_, index) => (
                    <div className="update-skeleton-row" key={index} aria-hidden="true">
                      <span className="update-skeleton-badge" />
                      <span className="update-skeleton-copy">
                        <span className="update-skeleton-title" />
                        <span className="update-skeleton-summary" />
                      </span>
                    </div>
                  ))}
                </div>
              ) : data.failedTypes?.includes("tool") && data.error ? (
                <div className="empty-state empty-tool">
                  {data.error}
                </div>
              ) : visiblePosts.length > 0 ? (
                visiblePosts.map((item) => (
                  <a
                    className="update-row"
                    key={item.id}
                    href={`/tools/${item.slug || createPostSlug(item.title)}`}
                  >
                    <CategoryBadge
                      category={getCategorySlugForType(item.type)}
                      label={getLocalizedCategoryLabel(item, language)}
                    />

                    <span className="update-title">
                      {getLocalizedPostTitle(item, language)}
                      <small>{getLocalizedPostSummary(item, language)}</small>
                    </span>
                  </a>
                ))
              ) : (
                <div className="empty-state empty-tool">
                  {filter !== "latest" ? getCategoryFilterEmptyText(language) : copy.empty}
                </div>
              )}
            </div>
          </section>
        </main>
      </div>

      <PortalFooter />
    </>
  );
}
