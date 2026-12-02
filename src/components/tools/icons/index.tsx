/* File Location: shivanyams/src/components/tools/icons/index.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 55d564bb0ef5a33912fe19f2270ac114767c93ce
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared exhaustive 20-tool identity registry with distinct outline artwork, SDK icons where matching, and per-tool light/dark palettes in utilities.css. Existing age, passport and signature artwork retained; unknown keys use the SDK ToolsIcon fallback. Runtime verification pending.
 */
import type { ReactNode } from "react";
import { GridIcon, ImagesIcon, ShieldCheckIcon, ToolsIcon, UnlockIcon } from "shivanya-ui";
import { isUtility, type Utility } from "../utilities";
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
    <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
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

function Outline({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

const artwork = {
  "age": <AgeCalculatorIcon />,
  "passport-photo": <PassportPhotoIcon />,
  "signature": <SignatureIcon />,
  "image-compressor": <Outline><path d="M4 14h6v6M10 14l-7 7M20 10h-6V4M14 10l7-7"/></Outline>,
  "image-converter": <Outline><path d="M3 8h16l-4-4M21 16H5l4 4M19 8l-4 4M5 16l4-4"/></Outline>,
  "image-resizer": <Outline><rect x="3" y="3" width="8" height="8" rx="1"/><path d="M13 3h8v8M3 13v8h8M15 21h6v-6M9 15l6-6M12 9h3v3"/></Outline>,
  "passport-sheet": <ImagesIcon size={26} color="current" decorative />,
  "background-remover": <Outline><path d="m4 13 9-9a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3l-9 9H8l-4-4a3 3 0 0 1 0-4ZM9 8l7 7M12 21h10"/></Outline>,
  "document-scanner": <Outline><path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3M3 12h18M7 7h10M7 17h10"/></Outline>,
  "image-to-pdf": <Outline><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M7 18l3-4 3 3 2-2 2 3"/><circle cx="9" cy="11" r="1"/></Outline>,
  "qr-code": <QrToolIcon />,
  "pdf-compressor": <Outline><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M12 10v8m-4-4 4 4 4-4"/></Outline>,
  "pdf-resizer": <Outline><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h5M14 2v6h6v3"/><rect x="12" y="13" width="9" height="9" rx="1"/><path d="m15 19 3-3m-3 0h3v3"/></Outline>,
  "pdf-unlock": <UnlockIcon size={26} color="current" decorative />,
  "pdf-protect": <ShieldCheckIcon size={26} color="current" decorative />,
  "pdf-merge": <Outline><rect x="3" y="3" width="7" height="8" rx="1"/><rect x="14" y="3" width="7" height="8" rx="1"/><path d="M6.5 11v3l5.5 3 5.5-3v-3M12 17v5m-3-3 3 3 3-3"/></Outline>,
  "pdf-split": <Outline><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 13 13M8 16l13-13M14 10l-2 2"/></Outline>,
  "pdf-rotate": <Outline><path d="M20 10a8 8 0 1 0-1.8 8M20 3v7h-7"/><path d="M12 7v5l3 2"/></Outline>,
  "pdf-remove-pages": <Outline><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M8 15h8"/></Outline>,
  "pdf-organizer": <GridIcon size={26} color="current" decorative />,
} satisfies Record<Utility, ReactNode>;

export function ToolIcon({ toolKey }: { toolKey?: string | null }) {
  const key = toolKey && isUtility(toolKey) ? toolKey : null;
  return (
    <span className="utility-tool-icon" data-tool-key={key ?? undefined} aria-hidden="true">
      {key ? artwork[key] : <ToolsIcon size={26} color="current" decorative />}
    </span>
  );
}
