/* File Location: shivanyams/src/components/animation/Clouds/Clouds.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 73e6818f3dbf916f0b5ecd3301c6df771fa88a6d
 * Both repositories are read-only references.
 */
// Cleanup Status: Cleanup Pending
// Cleanup Info: UI audit: procedural SVG cloud silhouettes, stable seeded placement and responsive compositor drift. Browser/build pending.

"use client";

import "./../../../styles/legacy/components/animation/Clouds/Clouds.css";

import { memo, useEffect, useId, useRef, type CSSProperties } from "react";

// Distinct silhouettes, from thin high clouds to broad layered cumulus.
const SHAPES = [
  "M6 48 Q12 36 34 37 Q43 18 66 25 Q82 5 111 18 Q133 10 151 29 Q175 21 190 39 Q214 37 222 49 Q243 49 246 55 Q206 65 155 60 Q91 65 37 58 Q12 58 6 48Z",
  "M3 42 Q23 32 49 33 Q68 20 91 28 Q114 14 139 29 Q164 19 186 34 Q218 28 247 42 Q221 51 171 47 Q113 55 65 46 Q26 49 3 42Z",
  "M4 52 Q12 35 31 39 Q36 20 56 23 Q63 7 84 14 Q103 0 122 17 Q146 5 160 24 Q185 12 198 35 Q224 30 244 49 Q234 65 191 62 Q143 73 96 65 Q37 67 4 52Z",
  "M5 35 Q40 23 74 31 Q103 17 141 28 Q172 22 199 33 Q233 29 246 38 Q208 48 161 41 Q119 49 76 40 Q30 44 5 35Z",
] as const;
const SLOTS = [
  [8, 23, 1.12], [26, 12, .8], [46, 31, 1.08], [71, 17, .9],
  [15, 47, .85], [58, 43, 1.15], [87, 34, .92], [38, 54, .78],
] as const;

export const Clouds = memo(function Clouds({ coverage = .38, daySeed = 0 }: { coverage?: number; daySeed?: number }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = ref.current;
    if (!layer) return;
    const sync = () => { layer.style.setProperty("--cloud-play", document.hidden ? "paused" : "running"); };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  const random = (n: number) => {
    const x = Math.sin((daySeed + 1) * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  return (
    <div ref={ref} className="hero-cloud-layer" aria-hidden="true">
      {SLOTS.map(([x, y, scale], index) => {
        const shape = SHAPES[(index + Math.floor(random(index + 21) * 4)) % SHAPES.length];
        const strength = Math.max(0, Math.min(1, (coverage * 8 - index) * .85));
        const style = {
          "--cloud-x": `${x + (random(index + 41) - .5) * 12}%`,
          "--cloud-y": `${y + (random(index + 61) - .5) * 8}%`,
          "--cloud-scale": scale * (.85 + random(index + 81) * .3),
          "--cloud-strength": strength,
          "--cloud-speed": `${Math.round(140 + random(index + 101) * 150)}s`,
          "--cloud-delay": `${Math.round(-random(index + 121) * 130)}s`,
          "--cloud-distance": `${(index % 2 ? 1 : -1) * (18 + random(index + 141) * 24)}cqi`,
        } as CSSProperties;
        const gradient = `${id}-cloud-${index}`;
        return (
          <svg key={index} className="hero-cloud" viewBox="0 0 250 78" style={style}>
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--cloud-highlight, #f7fbff)" />
                <stop offset=".44" stopColor="var(--cloud-middle, #dbe8f4)" />
                <stop offset="1" stopColor="var(--cloud-shadow, #a7bfd8)" />
              </linearGradient>
            </defs>
            <path d={shape} fill={`url(#${gradient})`} />
            <path d="M22 48 Q50 35 77 42 T133 37 T194 43 Q220 42 232 51 Q185 60 131 55 Q65 62 22 48Z" fill="var(--cloud-shadow, #a7bfd8)" opacity=".17" />
          </svg>
        );
      })}
    </div>
  );
});
