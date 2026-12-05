/* File Location: shivanyams/src/components/animation/Stars/Stars.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2), read-only.
 * Repository Commit: 820919bb59f7402bc33ce4a49bb5a99dbf7392d2
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Existing responsive 60-point star field plus randomized one-shot meteor flights; timers and animation cleaned up on visibility/scene changes. Browser/build pending.
 */
"use client";

import { memo, useEffect, useRef, type CSSProperties } from "react";
import "./../../../styles/legacy/components/animation/Stars/Stars.css";

// Progressive, spaced sky coordinates: each width tier reveals more points.
const STAR_POINTS = [
  [80.6, 12.6, 2.91], [4.8, 64.5, 1.36], [86.2, 64.7, 1.35], [4.5, 16.7, 1.4],
  [46.5, 42.7, 2.11], [96.6, 35.3, 1.14], [40.9, 6.2, 1.3], [4.4, 39.4, 1.16],
  [45.5, 64.6, 2.28], [70.7, 36.3, 2.78], [35.3, 23.7, 1.42], [68.4, 53.3, 1.46],
  [57.3, 24.5, 2.16], [17.3, 51.2, 1.55], [23.1, 6.1, 1.19], [64.1, 8, 1.9],
  [18.3, 28, 1.96], [93.4, 5.6, 1.89], [88.4, 48.4, 2.91], [96.9, 20.3, 1.49],
  [32.9, 53.8, 2.44], [82.2, 33.5, 1.53], [47.8, 19.6, 1.26], [55, 53.7, 1.74],
  [31, 37.7, 2.22], [96.7, 58.2, 1.44], [78.3, 55.3, 1.2], [20.3, 66, 2.92],
  [12.7, 5.1, 2.38], [72.8, 8.1, 1.71], [56.4, 5.2, 1.65], [10.1, 48.2, 0.91],
  [87.6, 17.6, 2.42], [61.6, 39, 1.39], [25.3, 49.2, 1.14], [39.5, 36.4, 1.35],
  [62.3, 58.5, 3.01], [39.4, 60.2, 1.46], [91.6, 31.4, 1.83], [76.4, 34.2, 1.79],
  [12.8, 30.8, 2.1], [8.4, 27.3, 1.81], [35.2, 6.6, 0.93], [26.3, 26.1, 1.81],
  [68.9, 17.4, 2.38], [52.4, 24.4, 3.02], [30, 15.1, 0.97], [17.7, 6.2, 1.71],
  [51.2, 61.9, 1.98], [28.8, 60.2, 1.84], [65.3, 41.3, 1.56], [73.6, 59.9, 1.18],
  [92.6, 54.4, 1.96], [58.1, 42.8, 1.59], [58.3, 62.4, 2.63], [86, 34.3, 1.04],
  [8.5, 6, 2.49], [14.5, 65, 1.3], [22.8, 33.7, 0.86], [43, 33.4, 1.74],
] as const;

// A single transient meteor uses the actual available sky dimensions.
const Meteor = memo(function Meteor({ active }: { active: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!active) return;
    const element = ref.current;
    const parent = element?.parentElement;
    if (!element || !parent) return;
    // Preserve the non-null DOM types inside the scheduled function declaration.
    const node: HTMLSpanElement = element;
    const sky: HTMLElement = parent;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer = 0;
    let flight: Animation | undefined;
    let previousX = -1;
    let previousY = -1;
    const random = (min: number, max: number) => min + Math.random() * (max - min);
    const stop = () => { window.clearTimeout(timer); flight?.cancel(); flight = undefined; };
    const schedule = (first = false) => {
      if (document.hidden || reduced.matches) return;
      timer = window.setTimeout(launch, first ? random(1800, 4500) : random(6500, 22000));
    };
    function launch() {
      if (document.hidden || reduced.matches) return;
      const { width, height } = sky.getBoundingClientRect();
      if (width < 120 || height < 80) { schedule(); return; }
      const mobile = width <= 760;
      const direction = Math.random() < .5 ? -1 : 1;
      const angle = random(20, 48) * Math.PI / 180;
      const distance = Math.min(width * random(.17, .30), height * .30 / Math.sin(angle), mobile ? 120 : 260);
      const dx = Math.cos(angle) * distance * direction;
      const dy = Math.sin(angle) * distance;
      const tail = Math.min(random(mobile ? 25 : 45, mobile ? 65 : 105), width * .15);
      const minX = Math.max(tail + 6, 8 - dx);
      const maxX = Math.min(width - tail - 6, width - 8 - dx, width * (mobile ? .90 : .70));
      const minY = Math.max(12, tail * Math.sin(angle) + 6);
      const maxY = Math.max(minY, height * (mobile ? .45 : .50) - dy);
      let x = random(minX, Math.max(minX, maxX)), y = random(minY, maxY);
      // Avoid successive meteors starting at nearly the same point.
      for (let attempt = 0; attempt < 6 && Math.hypot(x - previousX, y - previousY) < Math.min(75, width * .16); attempt++) {
        x = random(minX, Math.max(minX, maxX)); y = random(minY, maxY);
      }
      previousX = x; previousY = y;
      node.style.left = `${x}px`;
      node.style.top = `${y}px`;
      node.style.setProperty("--meteor-length", `${tail}px`);
      node.style.setProperty("--meteor-angle", `${Math.atan2(dy, dx)}rad`);
      node.style.setProperty("--meteor-thickness", `${random(.8, 1.8)}px`);
      const peak = random(.62, .96);
      flight = node.animate([
        { transform: "translate(0,0)", opacity: 0, offset: 0 },
        { transform: `translate(${dx * .12}px,${dy * .12}px)`, opacity: peak, offset: .12 },
        { transform: `translate(${dx * .65}px,${dy * .65}px)`, opacity: peak * .8, offset: .65 },
        { transform: `translate(${dx}px,${dy}px)`, opacity: 0, offset: 1 },
      ], { duration: random(650, 1400), easing: "linear" });
      flight.onfinish = () => { flight = undefined; schedule(); };
    }
    const resume = () => { stop(); schedule(true); };
    document.addEventListener("visibilitychange", resume);
    reduced.addEventListener("change", resume);
    schedule(true);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", resume);
      reduced.removeEventListener("change", resume);
    };
  }, [active]);
  return <span ref={ref} className="hero-meteor" />;
});

export const Stars = memo(function Stars({ showMeteor = true, meteorActive = false }: { showMeteor?: boolean; meteorActive?: boolean }) {
  return (
    <div className="stars" aria-hidden="true">
      {STAR_POINTS.map(([x, y, size], index) => {
        const brightness = Math.min(0.95, (x < 50 ? 0.30 : 0.45) + size * 0.12 + (index * 7 % 9) * 0.018);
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
      {showMeteor && <Meteor active={meteorActive} />}
    </div>
  );
});
