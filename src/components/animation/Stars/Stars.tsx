/* File Location: shivanyams/src/components/animation/Stars/Stars.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2), read-only.
 * Repository Commit: b01831bcaa06f6d83355c2728f9c0e3dcd2569a0
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: One custom decorative star-field component (24 stable star spans and one existing meteor). No SDK equivalent required. CSS in src/styles/legacy/components/animation/Stars/Stars.css. Isolated Chromium responsive and reduced-motion checks passed; full portal integration pending.
 */
"use client";

import type { CSSProperties } from "react";
import "./../../../styles/legacy/components/animation/Stars/Stars.css";

// Stable, sparse sky coordinates. Additional points are revealed by container width.
const STAR_POINTS = [
  [7, 6, 1.3], [47, 5, 1.5], [85, 10, 2.1], [96, 29, 1.5],
  [12, 46, 1.4], [35, 57, 1.7], [65, 39, 1.8], [20, 24, 1.1],
  [30, 11, 1.5], [73, 6, 1.9], [91, 48, 1.3], [6, 66, 1.5],
  [55, 21, 1.4], [79, 27, 2.2], [43, 36, 1.2], [23, 63, 1.3],
  [62, 13, 1.7], [98, 15, 1.3], [14, 14, 1.2], [82, 42, 1.5],
  [36, 23, 1.2], [69, 51, 1.6], [92, 7, 1.7], [50, 64, 1.4],
] as const;

export function Stars() {
  return (
    <div className="stars" aria-hidden="true">
      {STAR_POINTS.map(([x, y, size], index) => {
        const brightness = x < 50 ? 0.38 + (index * 7 % 9) * 0.025 : 0.56 + (index * 7 % 9) * 0.04;
        const style = {
          "--star-x": `${x}%`,
          "--star-y": `${y}%`,
          "--star-size": `${size}px`,
          "--star-peak": brightness.toFixed(2),
          "--star-duration": `${(3.4 + (index * 1.37) % 4.6).toFixed(2)}s`,
          "--star-delay": `${(-((index * 1.73) % 8)).toFixed(2)}s`,
        } as CSSProperties;
        return <span key={index} className="star" style={style} />;
      })}
      <i className="shooting-star" />
    </div>
  );
}
