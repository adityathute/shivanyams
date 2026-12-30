/*
 * File Location: shivanyams/src/components/tools/ToolsPage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 58e543436f4cfe4f8bc837f19e6cb41ccce9cf26
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Published-only tools listing reuses shared CategoryListingHeader (SDK Select), ToolsCharacters, PortalFooter, PortalEmptyState, ToolIcon and ToolQuickUseDialog; existing SDK Button and BoltIcon preserve independent Quick Use. Existing sort, tags and tool registry unchanged. Four loading rows appear only when no cached tools exist; empty and failed initial loads retain the shared ToolsIcon. Tool-specific row sizing uses existing 44/38px icons. Browser/build and full legacy CSS audit pending.
 */
"use client";

import Link from "next/link";
import "./../../styles/legacy/components/portal/home/UpdatesSection.css";
import "./../../styles/legacy/components/tools/ToolsPage.css";

import { useMemo, useState } from "react";
import { BoltIcon, Button } from "shivanya-ui";
import { getLocalizedPostSummary, getLocalizedPostTitle, usePortalData, useRefreshPortalDataOnMount } from "../portal/data/portal-data";
import { slugify as createPostSlug } from "../../lib/slugify";
import { categoryConfig, CategoryListingHeader, useCategoryListingFilter, getCategoryFilterEmptyText } from "../portal/category/CategoryGrid";
import { PortalFooter } from "../portal/layout/footer/PortalFooter";
import { PortalEmptyState } from "../portal/category/PortalEmptyState";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { ToolsCharacters } from "./ToolsCharacters";
import { ToolQuickUseDialog } from "./ToolQuickUseDialog";
import { ToolIcon } from "./icons";
import { getQuickUtility } from "./utilities";
import { FreshPostBadge } from "../portal/utils/FreshPostBadge";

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

  const { filter, setFilter, visiblePosts, now } = useCategoryListingFilter(tools);
  const isLoading = data.loading && tools.length === 0;
  const hasLoadError = !data.loading && tools.length === 0 && data.failedTypes?.includes("tool") && Boolean(data.error);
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
                    <Link prefetch={false} className="portal-custom-tag" href={`/tags/${createPostSlug(tag)}`} key={tag}>{tag}</Link>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="tools-hero-visual" aria-hidden="true">
              <ToolsCharacters />
            </div>

          </section>

          <section className="tools-updates panel" id="updates" aria-busy={isLoading}>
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
              {isLoading ? (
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
              ) : hasLoadError ? (
                <PortalEmptyState title={data.error || "Unable to load content right now."} icon={categoryConfig["tools"].icon} />
              ) : visiblePosts.length > 0 ? (
                visiblePosts.map((item) => {
                  const utility = getQuickUtility(item.tool_details);
                  const title = getLocalizedPostTitle(item, language);
                  const freshBadge = <FreshPostBadge item={item} language={language} now={now} />;
                  return (
                    <div className="update-row tools-post-row" key={item.id}>
                      <Link prefetch={false}
                        className="tools-post-link"
                        href={`/tools/${item.slug || createPostSlug(item.title)}`}
                      >
                        <ToolIcon toolKey={item.tool_details?.tool_key} />
                        <span className="update-title">
                          {title}
                          {freshBadge}
                          <small>{getLocalizedPostSummary(item, language)}</small>
                        </span>
                      </Link>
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
