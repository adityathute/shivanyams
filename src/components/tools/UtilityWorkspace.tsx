/* File Location: shivanyams/src/components/tools/UtilityWorkspace.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 66f38e0090ba0d074ab6777b1f66302d8555b167
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared workspace dispatches registered calculators; SDK direct: 0, app-local: AgeCalculator (1); no CSS selectors, layout stays shared in utilities.css. Runtime checks pending.
 */
"use client";

import { AgeCalculator } from "./calculators/age/AgeCalculator";
import type { Utility } from "./utilities";

export function UtilityWorkspace({ tool, titleId }: { tool: Utility; titleId?: string }) {
  switch (tool) {
    case "age":
      return <AgeCalculator titleId={titleId} />;
    default:
      return null;
  }
}
