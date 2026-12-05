/*
 * File Location: shivanyams/src/components/tools/ToolsPage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 2ba5ec0880bc126fc9b26502159998aa0ecad54a
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared CategoryListingHeader (SDK Select) and useCategoryListingFilter provide category-specific localized ordering/filtering. Published-only listing replaces hardcoded UtilityCatalog. Optional Quick Use uses validated age-only registry and existing configuration.display_mode=both; shared ToolQuickUseDialog hosts existing UtilityWorkspace, with SDK Button and BoltIcon. Independent post link and modal button; desktop text/mobile icon, hero/tags/filter/loading/error/empty/footer retained. UI audit: app-local (5): CategoryListingHeader, ToolsCharacters, PortalFooter, ToolIcon, ToolQuickUseDialog; SDK (2): Button, BoltIcon. Shared UpdatesSection.css, ToolsPage.css and existing utilities.css (via UtilityWorkspace); runtime verification pending. Removed redundant generic category badge and redundant nested wrapper; individual ToolIcon and independent Quick Use retained; app-local component count reduced to five. Four loading rows and shared PortalEmptyState with existing SDK category icon; localized empty description and scoped shared CSS for available-height alignment. Existing populated rows, filters, hero and actions preserved. Browser/build verification pending.
 */
"use client";

import "./../../styles/legacy/components/portal/home/UpdatesSection.css";
import "./../../styles/legacy/components/tools/ToolsPage.css";

import { useMemo, useState } from "react";
import { BoltIcon, Button } from "shivanya-ui";
import { getLocalizedPostSummary, getLocalizedPostTitle, usePortalData, useRefreshPortalDataOnMount } from "../portal/data/portal-data";
import { createPostSlug } from "../portal/post/PortalPostDetail";
import { categoryConfig, CategoryListingHeader, useCategoryListingFilter, getCategoryFilterEmptyText } from "../portal/category/CategoryGrid";
import { PortalFooter } from "../portal/layout/footer/PortalFooter";
import { PortalEmptyState } from "../portal/category/PortalEmptyState";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { ToolsCharacters } from "./ToolsCharacters";
import { ToolQuickUseDialog } from "./ToolQuickUseDialog";
import { ToolIcon } from "./icons";
import { getQuickUtility } from "./utilities";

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
    quickUse: "Quick Use",
  },
  mr: {
    eyebrow: "SHIVANYAMS • ऑनलाइन टूल्स",
    title1: "उपयुक्त ऑनलाइन",
    title2: "टूल्स आणि कॅल्क्युलेटर",
    description:
      "तुमची दैनंदिन कामे सोपी करण्यासाठी उपयुक्त ऑनलाइन टूल्स आणि कॅल्क्युलेटर वापरा.",
    latest: "नवीन टूल्स",
    count: "टूल्स",
    empty: "सध्या कोणतेही टूल्स उपलब्ध नाहीत.",
    new: "नवीन",
    quickUse: "त्वरित वापर",
  },
  hi: {
    eyebrow: "SHIVANYAMS • ऑनलाइन टूल्स",
    title1: "उपयोगी ऑनलाइन",
    title2: "टूल्स और कैलकुलेटर",
    description:
      "अपने दैनिक कार्यों को आसान बनाने के लिए उपयोगी ऑनलाइन टूल्स और कैलकुलेटर का उपयोग करें।",
    latest: "नए टूल्स",
    count: "टूल्स",
    empty: "अभी कोई टूल उपलब्ध नहीं है।",
    new: "नया",
    quickUse: "त्वरित उपयोग",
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
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const activePost = tools.find((item) => item.id === activePostId);
  const activeUtility = getQuickUtility(activePost?.tool_details);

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
      <div className="tools-page category-listing-page">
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
              ) : data.failedTypes?.includes("tool") && data.error ? (
                <PortalEmptyState title={data.error || "Unable to load content right now."} icon={categoryConfig["tools"].icon} />
              ) : visiblePosts.length > 0 ? (
                visiblePosts.map((item) => {
                  const utility = getQuickUtility(item.tool_details);
                  const title = getLocalizedPostTitle(item, language);
                  return (
                    <div className="update-row tools-post-row" key={item.id}>
                      <a
                        className="tools-post-link"
                        href={`/tools/${item.slug || createPostSlug(item.title)}`}
                      >
                        <ToolIcon toolKey={item.tool_details?.tool_key} />
                        <span className="update-title">
                          {title}
                          <small>{getLocalizedPostSummary(item, language)}</small>
                        </span>
                      </a>
                      {utility ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="tools-quick-use"
                          startIcon={<BoltIcon size={16} color="current" decorative />}
                          aria-label={`${copy.quickUse}: ${title}`}
                          aria-haspopup="dialog"
                          onClick={() => setActivePostId(item.id)}
                        >
                          <span className="tools-quick-label">{copy.quickUse}</span>
                        </Button>
                      ) : null}
                    </div>
                  );
                })
              ) : (
                <PortalEmptyState title={filter !== "latest" ? getCategoryFilterEmptyText(language) : copy.empty} description={language === "en" ? "New tools will appear here as soon as they are published." : language === "mr" ? "नवीन टूल्स प्रकाशित झाल्यावर येथे दिसतील." : "नए टूल्स प्रकाशित होते ही यहाँ दिखाई देंगे।"} icon={categoryConfig["tools"].icon} />
              )}
            </div>
          </section>

          <ToolQuickUseDialog tool={activeUtility} instanceKey={activePostId} onClose={() => setActivePostId(null)} />
        </main>
      </div>

      <PortalFooter />
    </>
  );
}
