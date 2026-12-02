/* File Location: shivanyams/src/components/tools/ToolQuickUseDialog.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 55d564bb0ef5a33912fe19f2270ac114767c93ce
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared native Quick Use dialog for listing and related posts; SDK Button (1), app-local UtilityWorkspace (1); utilities.css; unique accessible title, native focus/escape retained. Browser checks pending.
 */
"use client";

import { useEffect, useId, useRef } from "react";
import { Button } from "shivanya-ui";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { UtilityWorkspace } from "./UtilityWorkspace";
import type { Utility } from "./utilities";

const closeLabels = { en: "Close", mr: "बंद करा", hi: "बंद करें" } as const;

export function ToolQuickUseDialog({ tool, instanceKey, onClose }: {
  tool: Utility | null;
  instanceKey: string | null;
  onClose: () => void;
}) {
  const { language } = usePortalLanguage();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (tool && !dialog.open) dialog.showModal();
    if (!tool && dialog.open) dialog.close();
  }, [tool]);

  return (
    <dialog ref={dialogRef} className="utility-dialog tools-quick-dialog" aria-labelledby={titleId} onClose={onClose}>
      <Button type="button" variant="outline" size="sm" className="utility-close" onClick={() => dialogRef.current?.close()}>
        {closeLabels[language] ?? closeLabels.en}
      </Button>
      {tool && <UtilityWorkspace key={instanceKey || tool} tool={tool} titleId={titleId} />}
    </dialog>
  );
}
