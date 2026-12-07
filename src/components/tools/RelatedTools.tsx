/* File Location: shivanyams/src/components/tools/RelatedTools.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: e547fa45200d704a88d60d2558ddb48b3cff732e
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Related tool rows with localized title/one-line summary and independent modal action. SDK Button, BoltIcon (2); app-local ToolIcon, ToolQuickUseDialog (2); utilities.css; no duplicate calculator. Runtime verification pending. Shared equivalent localized text helper; existing UI/CSS unchanged.
 */
"use client";

import { useState } from "react";
import { BoltIcon, Button } from "shivanya-ui";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { getLocalizedText as localized } from "../portal/utils/post-display";
import type { RelatedPortalPost } from "../portal/data/portal-data";
import { ToolIcon } from "./icons";
import { getQuickUtility } from "./utilities";
import { ToolQuickUseDialog } from "./ToolQuickUseDialog";
import "./utilities.css";

const quickLabels = { en: "Quick Use", mr: "त्वरित वापर", hi: "त्वरित उपयोग" } as const;
export function RelatedTools({ tools }: { tools: RelatedPortalPost[] }) {
  const { language } = usePortalLanguage();
  const [activeId, setActiveId] = useState<number | null>(null);
  const active = tools.find(tool => tool.id === activeId);
  const quickUse = quickLabels[language] ?? quickLabels.en;

  return (
    <>
      <div className="portal-related-tools-list">
        {tools.map(tool => {
          const title = localized(language, tool.title_en, tool.title_mr, tool.title_hi) || tool.slug;
          const description = localized(language, tool.summary_en, tool.summary_mr, tool.summary_hi);
          const quick = getQuickUtility(tool.tool_details);
          return (
            <div className="portal-related-tool-row" key={tool.id}>
              <a className="portal-related-tool-link" href={`/tools/${encodeURIComponent(tool.slug)}`}>
                <ToolIcon toolKey={tool.tool_details?.tool_key} />
                <span className="portal-related-tool-copy">
                  <strong>{title}</strong>
                  {description && <small title={description}>{description}</small>}
                </span>
              </a>
              {quick && <Button type="button" variant="outline" size="sm" className="tools-quick-use" startIcon={<BoltIcon size={16} color="current" decorative />} aria-label={`${quickUse}: ${title}`} aria-haspopup="dialog" onClick={() => setActiveId(tool.id)}>{quickUse}</Button>}
            </div>
          );
        })}
      </div>
      <ToolQuickUseDialog tool={active ? getQuickUtility(active.tool_details) : null} instanceKey={activeId === null ? null : String(activeId)} onClose={() => setActiveId(null)} />
    </>
  );
}
