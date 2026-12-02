/* File Location: shivanyams/src/components/tools/icons/index.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 55d564bb0ef5a33912fe19f2270ac114767c93ce
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared ToolIcon mapping: 4 rendered types (SDK CropIcon, EditIcon and ToolsIcon; app-local AgeCalculatorIcon); CSS: ../utilities.css tool-specific wrapper. Registry fallback for unknown tools. Runtime verification pending.
 */
import { CropIcon, EditIcon, ToolsIcon } from "shivanya-ui";
import { AgeCalculatorIcon } from "./AgeCalculatorIcon";

export function ToolIcon({ toolKey }: { toolKey?: string | null }) {
  return (
    <span className={"utility-tool-icon" + (toolKey === "passport-photo" ? " utility-passport-icon" : toolKey === "signature" ? " utility-signature-icon" : "")} aria-hidden="true">
      {toolKey === "age" ? <AgeCalculatorIcon /> : toolKey === "passport-photo" ? <CropIcon size={26} color="current" decorative /> : toolKey === "signature" ? <EditIcon size={26} color="current" decorative /> : <ToolsIcon size={26} color="current" decorative />}
    </span>
  );
}
