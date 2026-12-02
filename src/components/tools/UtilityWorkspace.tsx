/* File Location: shivanyams/src/components/tools/UtilityWorkspace.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: e2f311928be9838bd9ee99d81ca31f2c940bc335
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared workspace dispatches registered tool implementations and forwards optional showTitle to avoid duplicate modal heading; SDK direct: 0; app-local AgeCalculator, ImageEditor, QrGenerator, PdfWorkspace and DocumentGenerator (5); runtime checks pending.
 */
"use client";

import { AgeCalculator } from "./calculators/age/AgeCalculator";
import { QrGenerator } from "./generators/qr/QrGenerator";
import { DocumentGenerator } from "./generators/documents/DocumentGenerator";
import { PdfWorkspace } from "./pdf/PdfWorkspace";
import { ImageEditor } from "./images/image-editor/ImageEditor";
import type { Utility } from "./utilities";

export function UtilityWorkspace({ tool, titleId, showTitle = true }: { tool: Utility; titleId?: string; showTitle?: boolean }) {
  switch (tool) {
    case "age":
      return <AgeCalculator titleId={titleId} showTitle={showTitle} />;
    case "passport-photo":
    case "signature":
    case "image-compressor":
    case "image-converter":
    case "image-resizer":
    case "passport-sheet":
    case "background-remover":
    case "document-scanner":
    case "image-to-pdf":
      return <ImageEditor key={tool} tool={tool} titleId={titleId} showTitle={showTitle} />;
    case "document-generator":
      return <DocumentGenerator titleId={titleId} showTitle={showTitle} />;
    case "qr-code":
      return <QrGenerator titleId={titleId} showTitle={showTitle} />;
    case "pdf-compressor":
    case "pdf-resizer":
    case "pdf-unlock":
    case "pdf-protect":
    case "pdf-merge":
    case "pdf-split":
    case "pdf-rotate":
    case "pdf-remove-pages":
    case "pdf-organizer":
      return <PdfWorkspace key={tool} tool={tool} titleId={titleId} showTitle={showTitle} />;
    default:
      return null;
  }
}
