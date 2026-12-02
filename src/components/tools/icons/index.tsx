/* File Location: shivanyams/src/components/tools/icons/index.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 55d564bb0ef5a33912fe19f2270ac114767c93ce
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared ToolIcon mapping for registered tools (SDK ToolsIcon, CropIcon, ImageIcon, FileTextIcon; app-local AgeCalculatorIcon, PassportPhotoIcon, SignatureIcon and QrToolIcon); CSS: ../utilities.css tool-specific wrapper. Registry fallback for unknown tools. Runtime verification pending.
 */
import { CropIcon, ImageIcon, FileTextIcon, ToolsIcon } from "shivanya-ui";
import { AgeCalculatorIcon } from "./AgeCalculatorIcon";

function PassportPhotoIcon() {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <rect x="3" y="2" width="18" height="20" rx="3" />
      <circle cx="12" cy="9" r="3" />
      <path d="M6.5 19v-1.2a5.5 5.5 0 0 1 11 0V19" />
    </svg>
  );
}

function QrToolIcon() {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <rect x="2" y="2" width="7" height="7" rx="1" /><rect x="15" y="2" width="7" height="7" rx="1" /><rect x="2" y="15" width="7" height="7" rx="1" />
      <path d="M5 5h1v1H5zM18 5h1v1h-1zM5 18h1v1H5zM13 13h4v4h5M13 19v3h4M20 13h2M20 20h2v2" />
    </svg>
  );
}

function SignatureIcon() {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M3 17c3.6-4.8 8.9-13.2 10.5-12.8 2.5.7-3.2 9.8-6 12.9-2.1 2.3-4.5 1.8-3.9-.1.8-2.7 5.1-3 8.2-1.7 2.7 1.1 3.7-3.3 5.2-2.4.8.5-.5 2.8 1.2 2.7 1.1 0 1.9-1.6 3-2.6M3 21h18" />
    </svg>
  );
}

export function ToolIcon({ toolKey }: { toolKey?: string | null }) {
  return (
    <span className={"utility-tool-icon" + (toolKey === "passport-photo" ? " utility-passport-icon" : toolKey === "signature" ? " utility-signature-icon" : "")} aria-hidden="true">
      {toolKey === "age" ? <AgeCalculatorIcon /> : toolKey === "passport-photo" ? <PassportPhotoIcon /> : toolKey === "signature" ? <SignatureIcon /> : toolKey === "image-resizer" ? <CropIcon size={26} color="current" decorative /> : toolKey === "qr-code" ? <QrToolIcon /> : toolKey === "document-scanner" || toolKey === "image-to-pdf" || toolKey?.startsWith("pdf-") ? <FileTextIcon size={26} color="current" decorative /> : ["image-compressor","image-converter","image-resizer","passport-sheet","background-remover","document-scanner"].includes(toolKey ?? "") ? <ImageIcon size={26} color="current" decorative /> : <ToolsIcon size={26} color="current" decorative />}
    </span>
  );
}
