/*
 * File Location: shivanyams/src/components/portal/home/HeroSection.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 8d9263c821dcaa3adb991ff876baec79309b64bb
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Existing legacy hero (8 custom animation/clock components) retained as opt-out fallback. New LifeHero and LifeArtwork are 2 app-local components; native preview select and semantic clock reused in design, no suitable SDK scene renderer. Scoped CSS in existing HeroSection.css. Runtime/browser verification and legacy migration pending.
 */
"use client";

import "./../../../styles/legacy/components/portal/home/HeroSection.css";

import { PortalClock } from "../../animation/Clock/PortalClock";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Language } from "shivanya-i18n";
import { usePortalLanguage } from "../context/PortalLanguageContext";
import { baseDictionary, getBaseText } from "../../../i18n/dictionaries/base";
import { LandscapeTerrain } from "../../animation/LandscapeTerrain/LandscapeTerrain";
import { BanyanTree } from "../../animation/BanyanTree/BanyanTree";
import { GovernmentBuilding } from "../../animation/GovernmentBuilding/GovernmentBuilding";
import { Stars } from "../../animation/Stars/Stars";
import { Sun } from "../../animation/Sun/Sun";
import { Moon } from "../../animation/Moon/Moon";
import { Clouds } from "../../animation/Clouds/Clouds";

type SceneTime = "dawn" | "day" | "sunset" | "night";
type PreviewTime = SceneTime | "auto";

const SCENE_BOUNDARIES = [5, 7, 18, 19] as const;

function getSceneTime(): SceneTime {
  const hour = new Date().getHours();
  const [dawn, day, sunset, night] = SCENE_BOUNDARIES;

  if (hour >= dawn && hour < day) return "dawn";
  if (hour >= day && hour < sunset) return "day";
  if (hour >= sunset && hour < night) return "sunset";

  return "night";
}

const ENABLE_SCENE_TESTER = true; // Set to false to use current local time only.
const SCENE_PREVIEW_STORAGE_KEY = "shivanyams-hero-scene-preview";
const SCENE_PREVIEWS: readonly PreviewTime[] = ["auto", "dawn", "day", "sunset", "night"];

function isPreviewTime(value: string | null): value is PreviewTime {
  return SCENE_PREVIEWS.some(preview => preview === value);
}

// Static, trusted configuration only. The parser runs this before the hero artwork
// is parsed, without waiting for the React bundle or mutating the surrounding page.
const INITIAL_SCENE_SCRIPT = `(function(){
  var hero = document.currentScript && document.currentScript.parentElement;
  if (!hero) return;
  var hour = new Date().getHours();
  var bounds = ${JSON.stringify(SCENE_BOUNDARIES)};
  var scene = hour >= bounds[0] && hour < bounds[1] ? "dawn" :
    hour >= bounds[1] && hour < bounds[2] ? "day" :
    hour >= bounds[2] && hour < bounds[3] ? "sunset" : "night";
  if (${ENABLE_SCENE_TESTER}) {
    try {
      var saved = localStorage.getItem(${JSON.stringify(SCENE_PREVIEW_STORAGE_KEY)});
      if (saved !== "auto" && ${JSON.stringify(SCENE_PREVIEWS)}.indexOf(saved) !== -1) scene = saved;
    } catch (_) {}
  }
  hero.classList.replace("scene-day", "scene-" + scene);
})();`;

function getSavedPreview(): PreviewTime {
  if (!ENABLE_SCENE_TESTER) return "auto";
  try {
    const value = window.localStorage.getItem(SCENE_PREVIEW_STORAGE_KEY);
    return isPreviewTime(value) ? value : "auto";
  } catch {
    return "auto";
  }
}

function LegacyHeroSection() {
  const { language } = usePortalLanguage();

  const t = (key: keyof typeof baseDictionary) =>
    getBaseText(key, language as Language);

  const [scene, setScene] = useState<{ time: SceneTime; preview: PreviewTime } | null>(null);
  const preview = scene?.preview ?? "auto";
  const [sceneTransitionsReady, setSceneTransitionsReady] = useState(false);

  const activeScene = scene ? (!ENABLE_SCENE_TESTER || preview === "auto" ? scene.time : preview) : "day";

  const handlePreviewChange = (value: string) => {
    if (!ENABLE_SCENE_TESTER || !isPreviewTime(value)) return;
    setScene(current => ({ time: current?.time ?? getSceneTime(), preview: value }));
    try {
      window.localStorage.setItem(SCENE_PREVIEW_STORAGE_KEY, value);
    } catch {
      // Scene testing remains usable when storage is blocked.
    }
  };

  useEffect(() => {
    const updateScene = () => {
      const time = getSceneTime();
      setScene(current => current?.time === time ? current : { time, preview: current?.preview ?? getSavedPreview() });
    };

    updateScene();

    const interval = window.setInterval(updateScene, 60_000);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!scene || sceneTransitionsReady) return;
    let secondFrame = 0;
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => setSceneTransitionsReady(true));
    });
    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [scene, sceneTransitionsReady]);

  return (
    <section className={`hero home-scene-hero scene-${activeScene}${sceneTransitionsReady ? " scene-transitions-ready" : ""}`} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: INITIAL_SCENE_SCRIPT }} />
      {ENABLE_SCENE_TESTER && (
        <div className="scene-tester">
          <select
            value={preview}
            onChange={(event) => handlePreviewChange(event.target.value)}
            aria-label="Preview scene"
          >
            <option value="auto">Auto</option>
            <option value="dawn">Sunrise</option>
            <option value="day">Day</option>
            <option value="sunset">Sunset</option>
            <option value="night">Night</option>
          </select>
        </div>
      )}

      <div className="hero-copy">
        <span className="eyebrow">{t("heroEyebrow")}</span>

        <h1>
          {t("heroTitleLine1")}
          <br />
          {t("heroTitleLine2")}
        </h1>

        <p>{t("heroDescription")}</p>
        <PortalClock />
      </div>

      <div className="hero-art" aria-hidden="true">
        <div className="sky-glow" />
        <div className="sky-horizon" />

        <Sun />
        <Moon />
        <Stars />
        <Clouds />

        <div className="landscape">
          <LandscapeTerrain />

          <GovernmentBuilding />

          <div className="banyan-tree">
            <BanyanTree />
          </div>
        </div>

        <div className="scene-label">
          <span className="scene-label-dot" />
          <span className="home-scene-greeting home-scene-greeting-dawn">Good morning</span>
          <span className="home-scene-greeting home-scene-greeting-day">Have a great day</span>
          <span className="home-scene-greeting home-scene-greeting-sunset">Good evening</span>
          <span className="home-scene-greeting home-scene-greeting-night">Good night</span>
        </div>
      </div>
    </section>
  );
}


// The story is generated locally. Changing the cycle length stretches its timeline;
// no per-second images, network requests, or persistent frame cache are needed.
const LIFE_ENGINE_CONFIG = {
  enabled: true,
  cycleDurationDays: 1,
  updateIntervalMs: 1000,
  enableTester: ENABLE_SCENE_TESTER,
} as const;

const LIFE_STORAGE_KEY = "shivanyams-life-preview-v1";
const LIFE_PREVIEWS = ["auto", "dawn", "day", "sunset", "night", "preview"] as const;
type LifePreview = (typeof LIFE_PREVIEWS)[number];
const LIFE_PALETTE = [
  [0, [25, 43, 69], [57, 81, 106]],
  [4, [34, 49, 78], [78, 92, 119]],
  [6, [247, 193, 164], [255, 231, 196]],
  [9, [185, 224, 240], [230, 244, 230]],
  [12, [173, 219, 242], [229, 246, 236]],
  [16, [199, 225, 233], [244, 238, 204]],
  [18, [229, 163, 155], [255, 219, 176]],
  [20, [37, 54, 83], [75, 91, 120]],
  [24, [25, 43, 69], [57, 81, 106]],
] as const;

function isLifePreview(value: string | null): value is LifePreview {
  return LIFE_PREVIEWS.some(mode => mode === value);
}

// Keep this function self-contained: it is also serialized into the parser-time
// bootstrap. All configuration and DOM targets are explicit arguments.
function paintLife(
  hero: HTMLElement,
  now: Date,
  mode: LifePreview,
  previewStart: number,
  days: number,
  palette: typeof LIFE_PALETTE,
  locale: string,
) {
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const smooth = (v: number) => { const a = clamp(v); return a * a * (3 - 2 * a); };
  const mix = (a: readonly number[], b: readonly number[], f: number) =>
    "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(",") + ")";
  const localSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const ordinal = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  const cycleDays = Math.max(1, Math.floor(days));
  const offset = ((ordinal % cycleDays + cycleDays) % cycleDays) * 86400;
  let hour = (offset + localSeconds) / (3600 * cycleDays);
  if (mode === "dawn") hour = 6;
  else if (mode === "day") hour = 11;
  else if (mode === "sunset") hour = 18;
  else if (mode === "night") hour = 23;
  else if (mode === "preview") hour = ((now.getTime() - previewStart) % 60000 + 60000) % 60000 / 2500;
  let index = 0;
  while (index < palette.length - 2 && hour > palette[index + 1][0]) index++;
  const a = palette[index], b = palette[index + 1];
  const f = smooth((hour - a[0]) / (b[0] - a[0]));
  const light = smooth((hour - 4.5) / 3) * smooth((20 - hour) / 3);
  const night = 1 - light;
  const sunT = clamp((hour - 5.5) / 13);
  const moonT = ((hour + 5) % 24) / 12;
  const sunOpacity = smooth((hour - 5) / 1.5) * smooth((19.5 - hour) / 1.5);
  const moonOpacity = night * smooth(moonT * 8) * smooth((1 - moonT) * 8);
  const brightness = a[1][0] + (b[1][0] - a[1][0]) * f;
  // Keep the copy readable rather than interpolating through low-contrast gray.
  const dark = brightness < 125;
  const vars: Record<string, string> = {
    "--life-sky": mix(a[1], b[1], f),
    "--life-horizon": mix(a[2], b[2], f),
    "--life-far": mix([52, 72, 92], [154, 181, 182], light),
    "--life-near": mix([43, 69, 76], [117, 155, 142], light),
    "--life-water": mix([34, 58, 78], [150, 191, 183], light),
    "--life-ground": mix([35, 62, 59], [132, 165, 111], light),
    "--life-leaf": mix([30, 61, 57], [78, 133, 88], light),
    "--life-leaf-light": mix([42, 77, 69], [114, 161, 107], light),
    "--life-bark": mix([58, 53, 50], [119, 91, 64], light),
    "--life-cloud": mix([148, 163, 185], [255, 249, 238], light),
    "--life-cloud-opacity": String(.16 + light * .48),
    "--life-light": String(light),
    "--life-night": String(night),
    "--life-sun-opacity": String(sunOpacity),
    "--life-moon-opacity": String(moonOpacity),
    "--life-sun-x": (660 + sunT * 490) + "px",
    "--life-sun-y": (270 - 205 * Math.sin(sunT * Math.PI)) + "px",
    "--life-moon-x": (670 + clamp(moonT) * 460) + "px",
    "--life-moon-y": (245 - 170 * Math.sin(clamp(moonT) * Math.PI)) + "px",
    "--life-person": String(smooth((hour - 4.5) / 1.5) * smooth((21 - hour) / 1.5)),
    "--life-book": String(smooth((hour - 8.5) / 1.5) * smooth((14 - hour) / 1.5)),
    "--life-care": String(smooth((hour - 13) / 1.5) * smooth((17.5 - hour) / 1.5)),
    "--text-color": dark ? "#ffffff" : "#173543",
    "--muted-color": dark ? "#e0eaf5" : "#355361",
    "--life-eyebrow": dark ? "#c1dcff" : "#215b89",
  };
  for (const key of Object.keys(vars)) hero.style.setProperty(key, vars[key]);

  // The real clock is independent of the animation preview. Update just these
  // nodes, not the translated hero or the SVG tree, once per second.
  const clock = hero.querySelector("time");
  const fullDate = hero.querySelector(".portal-clock-date-desktop");
  const shortDate = hero.querySelector(".portal-clock-date-mobile");
  const pad = (v: number) => String(v).padStart(2, "0");
  const time = pad(now.getHours() % 12 || 12) + ":" + pad(now.getMinutes()) + ":" +
    pad(now.getSeconds()) + (now.getHours() >= 12 ? " pm" : " am");
  if (clock) {
    clock.textContent = time;
    clock.dateTime = now.toISOString();
    clock.setAttribute("aria-label", time);
  }
  const dateKey = now.getFullYear() + "-" + now.getMonth() + "-" + now.getDate() + ":" + locale;
  if (hero.dataset.lifeDate !== dateKey) {
    const options: Intl.DateTimeFormatOptions = { day: "numeric", year: "numeric", weekday: "long", month: "long" };
    if (fullDate) fullDate.textContent = new Intl.DateTimeFormat(locale, options).format(now);
    if (shortDate) shortDate.textContent = new Intl.DateTimeFormat(locale, {
      ...options, weekday: locale === "en-IN" ? "short" : "long", month: locale === "en-IN" ? "short" : "long",
    }).format(now);
    hero.dataset.lifeDate = dateKey;
  }
}

function LifeArtwork() {
  return (
    <svg className="life-artwork" viewBox="0 0 1200 420" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
      <g className="life-stars" fill="#fff6e3">
        {Array.from({ length: 28 }, (_, i) => <circle key={i} cx={45 + (i * 173) % 1120} cy={18 + (i * 71) % 170} r={i % 4 === 0 ? 1.8 : 1} />)}
      </g>
      <g className="life-sun">
        <circle r="52" fill="#fff0b4" opacity=".15" />
        <circle r="37" fill="#fff0b4" opacity=".28" />
        <circle r="25" fill="#fff3c8" />
      </g>
      <g className="life-moon">
        <circle r="34" fill="#e7eefc" opacity=".13" />
        <circle r="20" fill="#f4f4e8" />
        <circle cx="-6" cy="-5" r="4" fill="#d6dce0" />
        <circle cx="7" cy="8" r="5" fill="#dfe3e4" />
      </g>
      <g className="life-clouds">
        <path className="life-cloud life-cloud-first" d="M666 71 C637 71 634 48 659 43 C660 18 698 12 717 37 C741 23 773 39 769 55 C796 74 731 80 666 71Z" />
        <path className="life-cloud life-cloud-second" d="M953 123 C931 121 928 102 951 99 C956 78 984 75 999 95 C1025 83 1046 100 1040 116 C1060 132 995 132 953 123Z" />
        <path className="life-cloud life-cloud-third" d="M1092 58 C1071 56 1072 40 1092 36 C1099 15 1129 18 1140 34 C1165 24 1184 44 1170 56Z" />
      </g>
      <g className="life-landscape">
        <path className="life-far" d="M0 366 Q110 335 235 361 L390 306 L520 350 L680 235 L805 324 L970 208 L1100 308 L1200 251 V420 H0Z" />
        <path className="life-near" d="M0 388 Q220 348 420 383 Q580 330 730 362 Q920 289 1200 344 V420 H0Z" />
        <path className="life-water" d="M0 398 Q240 373 480 396 Q720 355 1200 367 V420 H0Z" />
        <g className="life-ripples" fill="none" stroke="#f7f7eb" strokeWidth="1.5" strokeLinecap="round">
          <path d="M520 405h60 M695 383h48 M1080 390h66 M1122 407h48 M780 404h37 M310 408h52" />
          <path d="M645 398h27 M1010 378h45 M1150 377h30" opacity=".5" />
        </g>
      </g>
      <g className="life-focus">
        <path className="life-ground" d="M610 420 Q680 361 800 362 Q950 350 1088 420Z" />
        <path className="life-bark" d="M783 371 Q804 313 792 222 L812 209 Q807 292 829 365 L850 378 L764 378Z" />
        <path className="life-branches" d="M802 290 Q779 245 732 222 M806 266 Q838 220 878 217" fill="none" strokeWidth="11" strokeLinecap="round" />
        <g className="life-canopy">
          <path className="life-leaf" d="M691 246 C658 220 686 185 723 184 C720 148 766 130 799 153 C831 115 883 136 893 174 C940 174 963 212 932 239 C920 268 863 267 835 253 C794 278 724 272 691 246Z" />
          <path className="life-leaf-light" d="M708 211 C696 187 736 167 755 183 C769 146 808 153 822 178 C854 148 886 177 880 200 C918 192 938 220 905 233 C850 220 800 242 758 229Z" />
          <path className="life-leaf" d="M720 238 Q762 213 802 242 Q842 219 880 244 Q834 268 790 251 Q756 264 720 238Z" />
        </g>
        <g className="life-person">
          <ellipse cx="940" cy="376" rx="32" ry="6" fill="#344f48" opacity=".25" />
          <path d="M936 360 Q909 348 913 370 Q925 381 940 370 Q958 382 970 369 Q973 350 944 360Z" fill="#526d70" />
          <path d="M929 330 Q940 323 951 330 L958 360 H922Z" fill="#c4a47e" />
          <circle cx="940" cy="316" r="10" fill="#b88e70" />
          <path d="M930 316 Q925 302 941 304 Q953 304 950 317 L945 310 Q936 315 930 316Z" fill="#4e443c" />
          <g className="life-rest-arms" fill="none" stroke="#b88e70" strokeWidth="5.5" strokeLinecap="round">
            <path d="M929 335 Q918 346 913 357 M951 335 Q962 346 967 357" />
          </g>
          <g className="life-book">
            <path d="M929 337 L934 351 M951 337 L946 351" fill="none" stroke="#b88e70" strokeWidth="5" strokeLinecap="round" />
            <path d="M921 341 L940 346 L959 341 L956 355 L940 360 L924 355Z" fill="#f6ead2" />
            <path d="M940 346v14" stroke="#a99a86" fill="none" />
          </g>
          <g className="life-care">
            <path d="M950 335 Q960 340 977 348" stroke="#b88e70" strokeWidth="5" fill="none" strokeLinecap="round" />
            <path d="M973 344h16v13h-16Z M988 347l13-6" fill="#8ca8a4" stroke="#8ca8a4" strokeWidth="4" strokeLinejoin="round" />
            <path className="life-drops" d="M1003 346l-2 5 M1007 349l-2 5 M1009 355l-2 5" stroke="#c7eff3" strokeWidth="2" strokeLinecap="round" />
          </g>
        </g>
        <g className="life-plant">
          <path d="M1012 377 Q1007 366 1013 349" className="life-branches" strokeWidth="2.5" fill="none" />
          <path className="life-leaf-light" d="M1011 362 Q997 348 994 358 Q1003 369 1011 362 M1011 354 Q1026 340 1028 350 Q1021 360 1011 354" />
        </g>
        <g className="life-flowers">
          {Array.from({ length: 12 }, (_, i) => <g key={i} transform={`translate(${670 + i * 29} ${386 + (i * 11) % 22})`}><path d="M0 10V0" stroke="#63845c" strokeWidth="1.5"/><circle r="2.6" fill={i % 2 ? "#f7d49e" : "#f4dfda"}/></g>)}
        </g>
        <g className="life-fireflies" fill="#fff0a1">
          {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={690 + (i * 79) % 390} cy={300 + (i * 29) % 98} r="2" style={{ animationDelay: `${-i * 0.8}s` }} />)}
        </g>
      </g>
      <g className="life-birds" fill="none" stroke="#48666d" strokeWidth="2.2" strokeLinecap="round">
        <path d="M788 91 Q795 82 802 91 Q809 82 816 91 M831 76 Q837 69 843 76 Q849 69 855 76 M867 100 Q872 94 877 100 Q882 94 887 100" />
      </g>
    </svg>
  );
}

function LifeHero() {
  const { language } = usePortalLanguage();
  const locale = language === "mr" ? "mr-IN" : language === "hi" ? "hi-IN" : "en-IN";
  const t = (key: keyof typeof baseDictionary) => getBaseText(key, language as Language);
  const heroRef = useRef<HTMLElement>(null);
  const modeRef = useRef<LifePreview>("auto");
  const previewStart = useRef(0);
  const [preview, setPreview] = useState<LifePreview>("auto");

  // Only trusted static config and a fixed locale are embedded. Suppression is
  // narrowly limited to DOM values intentionally initialized before hydration.
  const bootstrap = `(function(){
    var hero = document.currentScript && document.currentScript.parentElement;
    if (!hero) return;
    var mode = "auto";
    if (${LIFE_ENGINE_CONFIG.enableTester}) {
      try {
        var saved = localStorage.getItem(${JSON.stringify(LIFE_STORAGE_KEY)});
        if (${JSON.stringify(LIFE_PREVIEWS)}.indexOf(saved) !== -1) mode = saved;
      } catch (_) {}
    }
    var now = new Date();
    hero.dataset.lifeStart = String(now.getTime());
    hero.dataset.lifeMode = mode;
    (${paintLife.toString()})(hero, now, mode, now.getTime(), ${LIFE_ENGINE_CONFIG.cycleDurationDays}, ${JSON.stringify(LIFE_PALETTE)}, ${JSON.stringify(locale)});
  })();`;

  useLayoutEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    let mode: LifePreview = "auto";
    if (LIFE_ENGINE_CONFIG.enableTester) {
      try {
        const saved = window.localStorage.getItem(LIFE_STORAGE_KEY);
        if (isLifePreview(saved)) mode = saved;
      } catch { /* Storage is optional. */ }
    }
    modeRef.current = mode;
    previewStart.current = Number(hero.dataset.lifeStart) || Date.now();
    setPreview(mode);
    paintLife(hero, new Date(), mode, previewStart.current, LIFE_ENGINE_CONFIG.cycleDurationDays, LIFE_PALETTE, locale);
  }, [locale]);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    let timer: number | undefined;
    const update = () => paintLife(hero, new Date(), modeRef.current, previewStart.current, LIFE_ENGINE_CONFIG.cycleDurationDays, LIFE_PALETTE, locale);
    const syncVisibility = () => {
      window.clearInterval(timer);
      hero.classList.toggle("life-paused", document.hidden);
      if (!document.hidden) {
        update();
        timer = window.setInterval(update, LIFE_ENGINE_CONFIG.updateIntervalMs);
      }
    };
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, [locale]);

  const changePreview = (value: string) => {
    if (!LIFE_ENGINE_CONFIG.enableTester || !isLifePreview(value)) return;
    modeRef.current = value;
    previewStart.current = Date.now();
    setPreview(value);
    try { window.localStorage.setItem(LIFE_STORAGE_KEY, value); } catch { /* Storage is optional. */ }
    if (heroRef.current) paintLife(heroRef.current, new Date(), value, previewStart.current, LIFE_ENGINE_CONFIG.cycleDurationDays, LIFE_PALETTE, locale);
  };

  return (
    <section ref={heroRef} className="hero life-hero" suppressHydrationWarning>
      <div className="hero-copy">
        <span className="eyebrow">{t("heroEyebrow")}</span>
        <h1>{t("heroTitleLine1")}<br />{t("heroTitleLine2")}</h1>
        <p>{t("heroDescription")}</p>
        <div className="portal-clock">
          <time className="portal-clock-time" suppressHydrationWarning>--:--:--</time>
          <div className="portal-clock-date portal-clock-date-desktop" suppressHydrationWarning />
          <div className="portal-clock-date portal-clock-date-mobile" suppressHydrationWarning />
        </div>
      </div>
      {LIFE_ENGINE_CONFIG.enableTester && (
        <div className="scene-tester">
          <select value={preview} onChange={event => changePreview(event.target.value)} aria-label="Preview scene">
            <option value="auto">Auto</option>
            <option value="dawn">Sunrise</option>
            <option value="day">Day</option>
            <option value="sunset">Sunset</option>
            <option value="night">Night</option>
            <option value="preview">24h / 1 min</option>
          </select>
        </div>
      )}
      <LifeArtwork />
      <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: bootstrap }} />
    </section>
  );
}

export function HeroSection() {
  return LIFE_ENGINE_CONFIG.enabled ? <LifeHero /> : <LegacyHeroSection />;
}
