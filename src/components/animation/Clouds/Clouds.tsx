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
  "M5 54 C15 46 23 44 37 44 C34 32 50 23 65 29 C66 13 88 6 103 19 C117 5 142 12 150 27 C166 15 186 24 192 37 C212 30 230 42 245 52 C225 66 196 61 171 65 C135 70 113 62 80 66 C49 66 20 65 5 54Z",
  "M4 44 C30 32 45 35 63 30 C84 14 103 21 120 28 C141 18 161 23 175 32 C199 23 221 34 246 43 C219 52 197 49 172 52 C128 58 105 48 77 52 C50 54 21 51 4 44Z",
  "M5 55 C18 41 28 39 42 40 C37 25 57 16 73 23 C79 5 101 1 116 17 C133 4 152 9 163 27 C182 12 202 26 208 40 C227 34 239 44 246 54 C225 69 190 65 156 69 C116 75 89 65 54 68 C31 66 13 65 5 55Z",
  "M5 38 C29 29 48 32 71 26 C93 18 107 24 128 29 C151 20 177 28 198 31 C218 27 233 33 246 39 C219 49 199 43 174 47 C138 51 112 43 86 46 C54 47 28 45 5 38Z",
  "M4 53 C20 40 36 42 48 36 C55 22 72 16 89 27 C105 13 128 15 143 31 C162 20 180 28 192 39 C210 33 231 41 246 52 C211 63 181 58 148 64 C111 69 86 58 55 63 C31 64 15 60 4 53Z",
  "M5 46 C24 37 40 38 55 31 C71 20 88 24 104 33 C124 22 147 21 165 35 C192 28 221 34 246 45 C215 56 184 50 158 55 C122 60 98 50 66 55 C39 55 19 52 5 46Z",
] as const;
const SLOTS = [
  [26, 17, 1.08], [71, 13, .82], [50, 48, 1.04], [86, 48, .88],
  [14, 74, .83], [65, 77, 1.05], [40, 10, .70], [90, 25, .76],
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
        const shape = SHAPES[(index + Math.floor(random(index + 21) * SHAPES.length)) % SHAPES.length];
        const strength = Math.max(0, Math.min(1, (coverage * 8 - index) * .85));
        const style = {
          "--cloud-x": `${x + (random(index + 41) - .5) * 8}%`,
          "--cloud-y": `${y + (random(index + 61) - .5) * 6}%`,
          "--cloud-scale": scale * (.85 + random(index + 81) * .3),
          "--cloud-strength": strength,
          "--cloud-speed": `${Math.round(140 + random(index + 101) * 150)}s`,
          "--cloud-delay": `${Math.round(-random(index + 121) * 130)}s`,
          "--cloud-distance": `${(index % 2 ? 1 : -1) * (6 + random(index + 141) * 9)}cqi`,
        } as CSSProperties;
        const gradient = `${id}-cloud-${index}`;
        return (
          <svg key={index} className="hero-cloud" viewBox="0 0 250 78" style={style}>
            <defs>
              <linearGradient id={gradient} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0" stopColor="var(--cloud-highlight, #f7fbff)" />
                <stop offset=".44" stopColor="var(--cloud-middle, #dbe8f4)" />
                <stop offset="1" stopColor="var(--cloud-shadow, #a7bfd8)" />
              </linearGradient>
            </defs>
            <path d={shape} fill={`url(#${gradient})`} />
            <path d={shape} fill="var(--cloud-highlight, #f7fbff)" opacity=".16" transform="translate(0 -2) scale(1 .84)" />
            <path d={shape} fill="var(--cloud-shadow, #a7bfd8)" opacity=".12" transform="translate(5 15) scale(.96 .72)" />
          </svg>
        );
      })}
    </div>
  );
});
