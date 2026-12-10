/* File Location: shivanyams/src/components/tools/ToolQuickUseDialog.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 55d564bb0ef5a33912fe19f2270ac114767c93ce
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared native Quick Use dialog with separate localized header, existing SDK IconButton/CloseIcon (2) and iconRotateOnHover; app-local ToolIcon/UtilityWorkspace (2); header stays visible while body scrolls. Native focus/Escape retained; runtime checks pending. Quick Use post analytics source tracking; runtime checks pending.
 */
"use client";

import { useEffect, useId, useRef } from "react";
import { CloseIcon, IconButton } from "shivanya-ui";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { UtilityWorkspace } from "./UtilityWorkspace";
import { ToolIcon } from "./icons";
import { titles, type Utility } from "./utilities";
import { getPortalApiUrl } from "../portal/category/CategoryGrid";
import { recordPostView } from "../../lib/authenticated-fetch";
import { useAuth } from "shivanya-auth";

const closeLabels = { en: "Close", mr: "बंद करा", hi: "बंद करें" } as const;

export function ToolQuickUseDialog({ tool, instanceKey, onClose }: {
  tool: Utility | null;
  instanceKey: string | null;
  onClose: () => void;
}) {
  const { language } = usePortalLanguage();
  const { loading: authLoading } = useAuth();
  const trackedInstance = useRef<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const languageIndex = language === "mr" ? 1 : language === "hi" ? 2 : 0;
  const closeLabel = closeLabels[language] ?? closeLabels.en;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (tool && !dialog.open) {
      dialog.showModal();
     }
    if (!tool && dialog.open) dialog.close();
  }, [tool]);

  useEffect(() => {
    if (!tool) {
      trackedInstance.current = null;
      return;
    }
    if (authLoading || !instanceKey || trackedInstance.current === instanceKey) return;
    const postId = Number(instanceKey);
    if (!Number.isSafeInteger(postId) || postId <= 0) return;
    trackedInstance.current = instanceKey;
    void recordPostView(getPortalApiUrl(`content/${postId}/views/`), language, "quick_use")
      .catch(error => console.warn("Quick Use view tracking failed:", error));
  }, [tool, instanceKey, language, authLoading]);

  return (
    <dialog ref={dialogRef} className="utility-dialog tools-quick-dialog" aria-labelledby={titleId} onClose={onClose}>
      {tool && (
        <>
          <header className="utility-dialog-header">
            <h2 id={titleId} className="utility-work-title">
              <ToolIcon toolKey={tool} />
              <span>{titles[tool][languageIndex]}</span>
            </h2>
            <IconButton
              type="button"
              size="md"
              variant="ghost"
              iconRotateOnHover
              className="utility-close"
              aria-label={closeLabel}
              title={closeLabel}
              onClick={() => dialogRef.current?.close()}
            >
              <CloseIcon />
            </IconButton>
          </header>
          <div className="utility-dialog-body">
            <UtilityWorkspace key={instanceKey || tool} tool={tool} showTitle={false} />
          </div>
        </>
      )}
    </dialog>
  );
}
