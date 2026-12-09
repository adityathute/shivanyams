/* File Location: shivanyams/src/components/guide/GuidesCharacters.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 73e6818f3dbf916f0b5ecd3301c6df771fa88a6d
 * Both repositories are read-only references.
 */
"use client";

// Cleanup Status: Cleanup Pending
// Cleanup Info: Audited illustration composition, Next.js Image usage, SDK icon reuse and legacy stylesheet dependency. Remaining page/illustration styles are still under legacy stylesheet paths and require dedicated CSS migration before this file can be marked Clean.



import Image from "next/image";
import { GuideIcon } from "shivanya-ui";

import "./../../styles/legacy/components/guide/GuidesCharacters.css";

export function GuidesCharacters() {
  return (
    <div className="guides-characters">
      <div className="guides-character-circle" />

      <Image
        src="/images/guides/guides-960.webp"
        alt="Students learning through educational guides"
        width={960}
        height={480}
        sizes="(max-width: 600px) 480px, (max-width: 900px) 640px, 960px"
        priority
                        className="guides-characters-image"
      />

      <div className="guides-character-badge guides-badge-guide">
        <GuideIcon size={24} />
      </div>

      {/* <div className="guides-character-sparkle">✦</div> */}
    </div>
  );
}