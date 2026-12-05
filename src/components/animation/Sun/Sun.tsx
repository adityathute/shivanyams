/* File Location: shivanyams/src/components/animation/Sun/Sun.tsx
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: c78adaa1aaac9ed1c3a0e1343961a666fc8e424f
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Procedural Sun uses shared astronomical coordinates and local solar-eclipse disc overlap. Existing gradient and halo styling retained. No new assets or UI dependencies.
 */
"use client";

import type { CSSProperties } from "react";
import type { SkyState } from "../Moon/Moon";
import "./../../../styles/legacy/components/animation/Sun/Sun.css";

export function Sun({ sun, eclipse }: { sun?: SkyState["sun"]; eclipse?: SkyState["solar"] }) {
  const style = {
    "--sun-orbit-x": sun?.x ?? .5,
    "--sun-orbit-y": sun?.y ?? .5,
    "--solar-glow-factor": eclipse ? Math.max(.08, 1 - eclipse.coverage * .95) : 1,
  } as CSSProperties;
  return (
    <div className="sun-orbit" data-visible={sun?.visible ? "true" : "false"} data-eclipse={eclipse?.stage ?? "none"} style={style}>
      <div className="sun-rays">
        <div className="sun">
          {eclipse && (
            <svg className="solar-eclipse-disc" viewBox="0 0 100 100" aria-hidden="true">
              {eclipse.stage === "total" ? <circle cx="50" cy="50" r="50" fill="#192234" /> :
                <circle cx={eclipse.x} cy={eclipse.y} r={eclipse.radius} fill="#192234" />}
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}
