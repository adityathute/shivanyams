/*
 * File Location: shivanyams/src/components/results/ResultsCharacters.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: a3e802f7ba90b45a1d57fd180d9672e768de93fd
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Audited illustration composition, Next.js Image usage, SDK icon reuse and legacy stylesheet dependency. Remaining page/illustration styles are still under legacy stylesheet paths and require dedicated CSS migration before this file can be marked Clean.
 */
"use client";

// File Location: shivanyams/src/components/results/ResultsCharacters.tsx
// Reference Repositories: shivanya-sdk v1.0.0 (Master; shivanya-ui icons and shivanya-i18n types reused where applicable); shivanya-auth (private, version not verified)



import Image from "next/image";
import {
  ResultIcon,
} from "shivanya-ui";

import "./../../styles/legacy/components/results/ResultsCharacters.css";

export function ResultsCharacters() {
  return (
    <div className="results-characters">
      <div className="results-character-circle" />

      <Image
        src="/images/results/results-960.webp"
        alt="Students celebrating examination results"
        width={960}
        height={480}
        sizes="(max-width: 600px) 480px, (max-width: 900px) 640px, 960px"
        priority
                        className="results-characters-image"
      />

      <div className="results-character-badge results-badge-job">
        <ResultIcon size={24} />
      </div>
    </div>
  );
}