/* File Location: shivanyams/src/components/tools/icons/index.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: e2f311928be9838bd9ee99d81ca31f2c940bc335
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Exhaustive 21-tool identity registry; local outline SVG geometry recreated to match the approved screenshot (circular converter arrows, diagonal resize arrows, photo silhouette, gear document, open lock, circular rotate arrow, four-circle organizer). Existing palette and layout untouched; SDK FileTextIcon for Document Generator; ToolsIcon fallback retained. Visual browser verification pending.
 */
import type { ReactNode } from "react";
import { FileTextIcon, ToolsIcon } from "shivanya-ui";
import { isUtility, type Utility } from "../utilities";
import { AgeCalculatorIcon } from "./AgeCalculatorIcon";

function Outline({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

const artwork = {
  "age": <AgeCalculatorIcon />,
  "passport-photo": <Outline><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M8 2v4M16 2v4M6 20v-1a6 6 0 0 1 12 0v1"/><circle cx="12" cy="11.5" r="3.4"/></Outline>,
  "signature": <Outline><path d="M2.5 15.8c2.2-3 5.8-1.7 6.9-3.6 1.3-2.3.5-7.4 3.2-8.8 2-1.1 4.1.3 3.6 2.5-.2.9-.7 1.5-1.2 2M8.8 12.9c-.3 2.8-2.4 5.8-4.7 5.4-2-.3-2.3-2.1-1.6-2.5M9.5 14.2c2.6-1.2 3.8.1 4.6 2.5 1.1 2.9 3.1-1.7 4.5-.6 1.1 1 1.5 2.1 3 2.1M3 22h18"/></Outline>,
  "image-compressor": <Outline><path d="m3.5 20.5 7-7M4 13.5h6.5V20M20.5 3.5l-7 7M13.5 4v6.5H20"/></Outline>,
  "image-converter": <Outline><path d="M20.5 4v6h-6M3.5 20v-6h6M3.5 10a8.5 8.5 0 0 1 14.2-5.3l2.8 5.3M20.5 14a8.5 8.5 0 0 1-14.2 5.3L3.5 14"/></Outline>,
  "image-resizer": <Outline><path d="M14 4h6v6M20 4l-6 6M4 14v6h6M4 20l6-6"/></Outline>,
  "passport-sheet": <Outline><path d="m9 6 .4-1.8a2.8 2.8 0 0 1 3.2-2l7.5 1.5a2.8 2.8 0 0 1 2.2 3.3l-1.7 8.4a2.8 2.8 0 0 1-2.3 2.1"/><g transform="rotate(-12 9 15)"><rect x="2.5" y="8" width="13.5" height="13.5" rx="3"/><circle cx="7" cy="12" r="1.2"/><path d="m3 18 4-3 4 4 2-2 2.5 2"/></g></Outline>,
  "background-remover": <Outline><path d="m3 14 10-10a2 2 0 0 1 2.8 0l6.2 6.2a2 2 0 0 1 0 2.8l-7.8 8H9l-6-4.2a2 2 0 0 1 0-2.8ZM8 9l10 10M9 21h13"/></Outline>,
  "document-scanner": <Outline><path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3M7 12h10"/></Outline>,
  "image-to-pdf": <Outline><circle cx="10" cy="5" r="2.5"/><path d="m3.5 18 4.7-6a1.8 1.8 0 0 1 2.8 0l2.4 3 2.1-2.8a1.7 1.7 0 0 1 2.7 0l3.1 5.8a1.7 1.7 0 0 1-1.5 2.5H5a1.7 1.7 0 0 1-1.5-2.5Z"/></Outline>,
  "qr-code": <Outline><rect x="3" y="3" width="5" height="5" rx=".6"/><rect x="16" y="3" width="5" height="5" rx=".6"/><rect x="3" y="16" width="5" height="5" rx=".6"/><path d="M12 3v2m0 3v4H8m-5 0h1m8 4v5m4-9h5m-5 9v-5h5m0 4v1"/></Outline>,
  "pdf-compressor": <Outline><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M12 11v7m-3-3 3 3 3-3"/></Outline>,
  "pdf-resizer": <Outline><path d="M5 6V4a2 2 0 0 1 2-2h7l6 6v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2M14 2v6h6"/><circle cx="6" cy="13" r="2.7"/><path d="M6 8.5v1.8M6 15.7v1.8M1.5 13h1.8m5.4 0h1.8M2.8 9.8l1.3 1.3m3.8 3.8 1.3 1.3m0-6.4-1.3 1.3m-3.8 3.8-1.3 1.3"/></Outline>,
  "pdf-unlock": <Outline><rect x="3.5" y="11" width="17" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.6-2"/></Outline>,
  "pdf-protect": <Outline><path d="m12 2 8 4v6c0 4.7-3.6 8.3-8 10-4.4-1.7-8-5.3-8-10V6l8-4Z"/><path d="m9 12 2 2 4-5"/></Outline>,
  "pdf-merge": <Outline><rect x="2.5" y="2.5" width="8" height="8" rx="2"/><path d="M14 2.5h1.5a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H14m6-8a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2M2.5 14v2a4 4 0 0 0 4 4H11m-3-3 3 3-3 3"/><rect x="14" y="14" width="8" height="8" rx="2"/></Outline>,
  "pdf-split": <Outline><circle cx="6" cy="7" r="3"/><circle cx="6" cy="17" r="3"/><path d="m8.5 8.8 12 9.2m-12-2.8L20.5 6"/></Outline>,
  "pdf-rotate": <Outline><path d="M20.7 7.5A9 9 0 1 0 21 15M21 3v5.5h-5.5"/></Outline>,
  "pdf-remove-pages": <Outline><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M9 15h6"/></Outline>,
  "pdf-organizer": <Outline><circle cx="7" cy="7" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="7" cy="17" r="3"/><circle cx="17" cy="17" r="3"/></Outline>,
  "document-generator": <FileTextIcon size={26} color="current" decorative />,
} satisfies Record<Utility, ReactNode>;

export function ToolIcon({ toolKey }: { toolKey?: string | null }) {
  const key = toolKey && isUtility(toolKey) ? toolKey : null;
  return (
    <span className="utility-tool-icon" data-tool-key={key ?? undefined} aria-hidden="true">
      {key ? artwork[key] : <ToolsIcon size={26} color="current" decorative />}
    </span>
  );
}
