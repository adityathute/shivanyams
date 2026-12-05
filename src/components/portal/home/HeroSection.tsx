/*
 * File Location: shivanyams/src/components/portal/home/HeroSection.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: c78adaa1aaac9ed1c3a0e1343961a666fc8e424f
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Shared observer sky clock drives Sun and Moon; auto scene follows solar altitude, development-only date and phase preview retained. Solar eclipse dimming limited to artwork; development eclipse date presets, unified dismissible tester and synchronized accelerated preview clock. Temporary illustrated landscape mode hides legacy artwork without removing its implementation; sky colors and clock retained.
 */
"use client";

import "./../../../styles/legacy/components/portal/home/HeroSection.css";

import { PortalClock } from "../../animation/Clock/PortalClock";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Language } from "shivanya-i18n";
import { usePortalLanguage } from "../context/PortalLanguageContext";
import { baseDictionary, getBaseText } from "../../../i18n/dictionaries/base";
import { LandscapeTerrain } from "../../animation/LandscapeTerrain/LandscapeTerrain";
import { BanyanTree } from "../../animation/BanyanTree/BanyanTree";
import { Stars } from "../../animation/Stars/Stars";
import { Sun } from "../../animation/Sun/Sun";
import { Moon, useSky } from "../../animation/Moon/Moon";
import type { CSSProperties } from "react";
import { Clouds } from "../../animation/Clouds/Clouds";
import { ENABLE_SCENE_TESTER, SCENE_PREVIEWS, SCENE_PREVIEW_STORAGE_KEY, getSceneTime, type SceneTime, type PreviewTime } from "./hero-scene-config";

import { buildSkyPalette, SKY_PHASE_HOURS, type SkyPhase, type SkySeason } from "./hero-sky-palette";

function isPreviewTime(value: string | null): value is PreviewTime {
  return SCENE_PREVIEWS.some(preview => preview === value);
}

function getSavedPreview(): PreviewTime {
  if (!ENABLE_SCENE_TESTER) return "auto";
  try {
    const value = window.localStorage.getItem(SCENE_PREVIEW_STORAGE_KEY);
    return isPreviewTime(value) ? value : "auto";
  } catch {
    return "auto";
  }
}

// Temporary illustrated landscape preview; false restores the existing animated artwork.
const USE_ILLUSTRATED_LANDSCAPE = true;

const ECLIPSE_PRESETS = [
  { label: "Surya Grahan — 6 Feb 2027 (global)", time: "2027-02-06T16:00:00Z" },
  { label: "Chandra Grahan — 21 Feb 2027", time: "2027-02-20T23:12:00Z" },
  { label: "Surya Grahan — 2 Aug 2027 (India partial preview)", time: "2027-08-02T10:45:00Z" },
  { label: "Chandra Grahan — 18 Jul 2027 (global)", time: "2027-07-18T16:02:00Z" },
  { label: "Chandra Grahan — 17 Aug 2027 (global)", time: "2027-08-17T07:13:00Z" },
] as const;

function localPreviewDate(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export const HeroSection = memo(function HeroSection() {
  const { language } = usePortalLanguage();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const testerRef = useRef<HTMLDivElement>(null);
  const [testerOpen, setTesterOpen] = useState(false);
  useEffect(() => {
    if (!testerOpen) return;
    const outside = (event: PointerEvent) => { if (event.target instanceof Node && !testerRef.current?.contains(event.target)) setTesterOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setTesterOpen(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [testerOpen]);

  const t = (key: keyof typeof baseDictionary) =>
    getBaseText(key, language as Language);

  const [scene, setScene] = useState<{ time: SceneTime; preview: PreviewTime } | null>(null);
  const preview = scene?.preview ?? "auto";
  const [sceneTransitionsReady, setSceneTransitionsReady] = useState(false);
  const [moonPreviewDate, setMoonPreviewDate] = useState("");
  const [moonPreviewPhase, setMoonPreviewPhase] = useState("");

  const [skyPhase, setSkyPhase] = useState<SkyPhase | "">("");
  const [skySeason, setSkySeason] = useState<SkySeason | "">("");
  const [timelapse, setTimelapse] = useState(0);
  const [eclipseDemo, setEclipseDemo] = useState("");
  const [demoProgress, setDemoProgress] = useState(.5);
  const [testerRestored, setTesterRestored] = useState(false);
  useLayoutEffect(() => {
    if (ENABLE_SCENE_TESTER) {
      try {
        const saved = JSON.parse(localStorage.getItem("shivanyams-sky-tester-v2") || "{}");
        if (typeof saved.date === "string" && Number.isFinite(new Date(saved.date).getTime())) setMoonPreviewDate(saved.date);
        if (typeof saved.phase === "string" && Object.keys(SKY_PHASE_HOURS).includes(saved.phase)) setSkyPhase(saved.phase as SkyPhase);
        if (["spring","summer","monsoon","autumn","winter"].includes(saved.season)) setSkySeason(saved.season as SkySeason);
        if (["0","45","90","135","180","225","270","315"].includes(saved.moon)) setMoonPreviewPhase(saved.moon);
        if (["solar","annular","lunar","penumbral"].includes(saved.eclipse)) setEclipseDemo(saved.eclipse);
        if (typeof saved.progress === "number" && Number.isFinite(saved.progress)) setDemoProgress(Math.max(0, Math.min(1, saved.progress)));
      } catch { /* Storage is optional. */ }
    }
    setTesterRestored(true);
  }, []);
  useEffect(() => {
    if (!ENABLE_SCENE_TESTER || !testerRestored) return;
    try {
      localStorage.setItem("shivanyams-sky-tester-v2", JSON.stringify({ date: moonPreviewDate, phase: skyPhase, season: skySeason, moon: moonPreviewPhase, eclipse: eclipseDemo, progress: demoProgress }));
    } catch { /* Storage is optional. */ }
  }, [testerRestored, moonPreviewDate, skyPhase, skySeason, moonPreviewPhase, eclipseDemo, demoProgress]);


  useEffect(() => {
    if (!ENABLE_SCENE_TESTER || !timelapse) return;
    const timer = window.setInterval(() => {
      if (eclipseDemo) { setDemoProgress(current => (current + Math.min(timelapse, 5) / 120) % 1); return; }
      setMoonPreviewDate(current => {
        const date = current ? new Date(current) : new Date();
        return localPreviewDate(new Date(date.getTime() + timelapse * 60000));
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [timelapse, eclipseDemo]);

  const sceneDate = moonPreviewDate || (preview !== "auto" ? (() => {
    const date = new Date();
    date.setHours(preview === "dawn" ? 6 : preview === "day" ? 12 : preview === "sunset" ? 18 : 23, 0, 0, 0);
    return localPreviewDate(date);
  })() : "");
  const sky = useSky(ENABLE_SCENE_TESTER ? moonPreviewDate : "", ENABLE_SCENE_TESTER ? moonPreviewPhase : "", ENABLE_SCENE_TESTER ? preview : "auto", ENABLE_SCENE_TESTER ? eclipseDemo : "", demoProgress);
  const activeScene = scene && testerRestored ? (!ENABLE_SCENE_TESTER || (preview === "auto" || eclipseDemo) ? (sky?.scene ?? scene.time) : preview) : null;
  const paletteMinute = sceneDate || Math.floor(Date.now() / 60000);
  const palette = useMemo(() => {
    if (!scene || !testerRestored) return null;
    const paletteDate = typeof paletteMinute === "string" ? new Date(paletteMinute) : new Date(paletteMinute * 60000);
    return buildSkyPalette(
    Number.isFinite(paletteDate.getTime()) ? paletteDate : new Date(),
    skyPhase || (preview === "dawn" ? "sunrise" : preview === "day" ? "noon" : preview === "sunset" ? "sunset" : preview === "night" ? "night" : undefined),
    skySeason || undefined,
    );
  }, [scene, testerRestored, paletteMinute, skyPhase, preview, skySeason]);
  const skyStyle = useMemo(() => palette ? {
    ...Object.fromEntries(palette.colors.map((color, index) => [`--sky-v2-${index}`, color])),
    ...Object.fromEntries(Object.entries(palette.landscape).map(([name, value]) => [`--landscape-${name}`, value])),
    "--sky-v2-glow": palette.glow,
    "--sky-v2-glow-x": `${palette.glowX}%`,
    "--landscape-light-x": `${palette.glowX}%`,
    "--cloud-highlight": palette.clouds.highlight,
    "--cloud-middle": palette.clouds.middle,
    "--cloud-shadow": palette.clouds.shadow,
    "--cloud-opacity": palette.clouds.opacity,
    "--scene-copy-color": palette.landscape.brightness < .68 ? "#f2f7ff" : "#143252",
    "--scene-copy-muted": palette.landscape.brightness < .68 ? "#c0d0e5" : "#36546f",
    "--scene-copy-accent": palette.landscape.brightness < .68 ? "#9bc5ff" : "#075be8",
  } as CSSProperties : undefined, [palette]);
  const eclipseStyle = { "--solar-darkening": (sky?.solar?.coverage ?? 0) * .62 } as CSSProperties;

  // One-way initial readiness gate. Keep the actual copy in flow so the skeleton
  // shares the exact responsive dimensions and translated line wrapping.
  const [initialAssetsReady, setInitialAssetsReady] = useState(false);
  const [initialSceneReady, setInitialSceneReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let timeout = 0;
    const image = new Image();
    const imageReady = USE_ILLUSTRATED_LANDSCAPE
      ? new Promise<void>(resolve => {
          const finish = () => resolve();
          image.onload = () => { void image.decode().catch(() => {}).then(finish); };
          image.onerror = finish;
          image.src = "/images/hero-landscape-v2.png";
          if (image.complete && image.naturalWidth) void image.decode().catch(() => {}).then(finish);
        })
      : Promise.resolve();
    const fontsReady = document.fonts.ready.catch(() => {});
    // A missing asset must not leave the homepage permanently blocked.
    const fallback = new Promise<void>(resolve => { timeout = window.setTimeout(resolve, 5000); });
    void Promise.race([Promise.all([imageReady, fontsReady]), fallback]).then(() => {
      if (!cancelled) setInitialAssetsReady(true);
      window.clearTimeout(timeout);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      image.onload = null;
      image.onerror = null;
    };
  }, []);
  useLayoutEffect(() => {
    if (initialSceneReady || !initialAssetsReady || !testerRestored || !sky || !palette) return;
    let next = 0;
    const frame = window.requestAnimationFrame(() => {
      next = window.requestAnimationFrame(() => setInitialSceneReady(true));
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(next);
    };
  }, [initialSceneReady, initialAssetsReady, testerRestored, sky, palette]);


  const handlePreviewChange = (value: string) => {
    if (!ENABLE_SCENE_TESTER || !isPreviewTime(value)) return;
    setScene(current => ({ time: current?.time ?? getSceneTime(), preview: value }));
    try {
      window.localStorage.setItem(SCENE_PREVIEW_STORAGE_KEY, value);
    } catch {
      // Scene testing remains usable when storage is blocked.
    }
  };

  // Preserve both complete translated lines even when fonts or available width change.
  useLayoutEffect(() => {
    const title = titleRef.current;
    if (!title) return;
    let active = true;
    let lastWidth = -1;
    let frame = 0;
    const fit = (force = false) => {
      if (!active) return;
      const available = title.clientWidth;
      if (!available || (!force && available === lastWidth)) return;
      lastWidth = available;
      title.style.removeProperty("--hero-title-fit");
      const lines = Array.from(title.children);
      const widest = Math.max(0, ...lines.map(line => line.getBoundingClientRect().width));
      if (widest > available) {
        const size = parseFloat(getComputedStyle(title).fontSize);
        title.style.setProperty("--hero-title-fit", `${size * (available - 2) / widest}px`);
      }
    };
    fit(true);
    const observer = new ResizeObserver(() => {
      if (frame || title.clientWidth === lastWidth) return;
      frame = window.requestAnimationFrame(() => { frame = 0; fit(); });
    });
    observer.observe(title);
    void document.fonts.ready.then(() => fit(true));
    return () => {
      active = false;
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [language]);

  // Measure the whole text block, including the live clock, rather than guessing its width.
  useLayoutEffect(() => {
    const hero = heroRef.current, copy = copyRef.current;
    if (!hero || !copy) return;
    const media = window.matchMedia("(max-width: 760px)");
    const update = () => {
      const bounds = hero.getBoundingClientRect();
      const text = copy.getBoundingClientRect();
      if (bounds.width <= 0 || bounds.height <= 0) return;
      const mobile = media.matches;
      const left = mobile ? 8 : Math.max(0, text.right - bounds.left + 12);
      const top = mobile ? Math.max(0, text.bottom - bounds.top + 8) : 10;
      const bottom = mobile ? Math.max(45, bounds.width * .12) : Math.max(55, bounds.width * .075);
      const room = bounds.width - left - 12 >= 80 && bounds.height - top - bottom >= 36;
      const values = {
        "--cloud-safe-left": `${Math.round(left)}px`,
        "--cloud-safe-top": `${Math.round(top)}px`,
        "--cloud-safe-bottom": `${Math.round(bottom)}px`,
        "--cloud-safe-visibility": room ? "visible" : "hidden",
      };
      Object.entries(values).forEach(([key, value]) => {
        if (hero.style.getPropertyValue(key) !== value) hero.style.setProperty(key, value);
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(hero);
    observer.observe(copy);
    media.addEventListener("change", update);
    return () => { observer.disconnect(); media.removeEventListener("change", update); };
  }, []);

  // The root head selects the initial scene before paint; hydration takes over here.
  useLayoutEffect(() => {
    const updateScene = () => {
      const time = getSceneTime();
      setScene(current => current?.time === time ? current : { time, preview: current?.preview ?? getSavedPreview() });
    };

    updateScene();

    const interval = window.setInterval(updateScene, 60_000);
    const onVisible = () => { if (!document.hidden) updateScene(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", updateScene);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", updateScene);
    };
  }, []);

  useEffect(() => {
    if (USE_ILLUSTRATED_LANDSCAPE || !scene || sceneTransitionsReady) return;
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
    <section ref={heroRef} aria-busy={!initialSceneReady} data-scene-loading={initialSceneReady ? "false" : "true"} className={`hero home-scene-hero${USE_ILLUSTRATED_LANDSCAPE ? " hero-illustration-mode" : ""} ${activeScene ? `scene-${activeScene}` : "scene-pending"}${sceneTransitionsReady ? " scene-transitions-ready" : ""}${USE_ILLUSTRATED_LANDSCAPE ? " sky-v2-ready" : ""}`} style={USE_ILLUSTRATED_LANDSCAPE ? skyStyle : undefined}>
      {ENABLE_SCENE_TESTER && (
        <div className="scene-tester" ref={testerRef} inert={!initialSceneReady}>
          <button type="button" className="scene-tester-toggle" aria-expanded={testerOpen} onClick={() => setTesterOpen(open => !open)}>Sky Tester {testerOpen ? "▴" : "▾"}</button>
          {testerOpen && (
            <div className="moon-preview-menu">
              <label>Sky phase<select value={skyPhase} onChange={event => {
                const phase = event.target.value as SkyPhase | "";
                setSkyPhase(phase); setTimelapse(0); setEclipseDemo(""); setMoonPreviewPhase(""); handlePreviewChange("auto");
                if (phase) {
                  const date = sceneDate ? new Date(sceneDate) : new Date();
                  const hour = SKY_PHASE_HOURS[phase];
                  date.setHours(Math.floor(hour), Math.round(hour % 1 * 60), 0, 0);
                  setMoonPreviewDate(localPreviewDate(date));
                } else setMoonPreviewDate("");
              }}>
                <option value="">Automatic sky</option>
                {Object.keys(SKY_PHASE_HOURS).map(phase => <option key={phase} value={phase}>{phase === "predawn" ? "Pre-dawn" : phase === "bluehour" ? "Blue hour" : phase === "golden" ? "Golden hour" : phase[0].toUpperCase() + phase.slice(1)}</option>)}
              </select></label>
              <label>Sky season<select value={skySeason} onChange={event => setSkySeason(event.target.value as SkySeason | "")}>
                <option value="">Automatic season</option>
                {["spring","summer","monsoon","autumn","winter"].map(season => <option key={season} value={season}>{season[0].toUpperCase() + season.slice(1)}</option>)}
              </select></label>
              {palette && <small>{palette.phase} · {palette.season}</small>}
              <label>Scene<select value={preview} onChange={event => { setSkyPhase(""); setEclipseDemo(""); setTimelapse(0); setMoonPreviewDate(""); setMoonPreviewPhase(""); handlePreviewChange(event.target.value); }}>
                <option value="auto">Auto</option>
                <option value="dawn">Sunrise</option>
                <option value="day">Day</option>
                <option value="sunset">Sunset</option>
                <option value="night">Night</option>
              </select></label>
              <label>Eclipse demonstration<select value={eclipseDemo} onChange={event => { setSkyPhase(""); setEclipseDemo(event.target.value); setDemoProgress(.5); setTimelapse(0); setMoonPreviewDate(event.target.value ? localPreviewDate(new Date(2027, event.target.value === "solar" ? 7 : event.target.value === "annular" ? 1 : 1, event.target.value === "solar" ? 2 : event.target.value === "annular" ? 6 : 21, event.target.value === "solar" ? 12 : event.target.value === "annular" ? 12 : 23)) : ""); setMoonPreviewPhase(""); handlePreviewChange("auto"); }}>
                <option value="">Actual sky</option>
                <option value="solar">Surya Grahan — Total</option>
                <option value="annular">Surya Grahan — Annular</option>
                <option value="lunar">Chandra Grahan — Total</option>
                <option value="penumbral">Chandra Grahan — Penumbral</option>
              </select></label>
              {eclipseDemo && <label>Eclipse progress<input type="range" min="0" max="1" step=".01" value={demoProgress} onChange={event => setDemoProgress(Number(event.target.value))} /></label>}
              <label>Eclipse preset<select value="" onChange={event => {
                if (!event.target.value) return;
                setSkyPhase("");
                setEclipseDemo("");
                setTimelapse(0);
                setMoonPreviewPhase("");
                handlePreviewChange("auto");
                setMoonPreviewDate(localPreviewDate(new Date(event.target.value)));
              }}>
                <option value="">Choose eclipse</option>
                {ECLIPSE_PRESETS.map(event => <option key={event.time} value={event.time}>{event.label}</option>)}
              </select></label>
              <label>Timelapse<select value={timelapse} onChange={event => {
                handlePreviewChange("auto");
                setMoonPreviewPhase("");
                setSkyPhase("");
                if (!eclipseDemo) setMoonPreviewDate(sceneDate || localPreviewDate(new Date()));
                setTimelapse(Number(event.target.value));
              }}>
                <option value={0}>Paused</option>
                <option value={1}>Slow — 4 minutes/sec</option>
                <option value={12}>Full day — 30 seconds</option>
                <option value={84}>Full week — 30 seconds</option>
                <option value={360}>30 days — 30 seconds</option>
                <option value={4380}>365 days — 30 seconds</option>
              </select></label>
              <label>Sky / eclipse date and time<input type="datetime-local" value={sceneDate} onChange={event => { setSkyPhase(""); setEclipseDemo(""); setTimelapse(0); setMoonPreviewPhase(""); handlePreviewChange("auto"); setMoonPreviewDate(event.target.value); }} /></label>
              <label>Phase preview<select value={moonPreviewPhase} onChange={event => { setEclipseDemo(""); setTimelapse(0); setMoonPreviewPhase(event.target.value); }}>
                <option value="">Actual sky</option>
                <option value="0">New Moon</option>
                <option value="45">Waxing Crescent</option>
                <option value="90">First Quarter</option>
                <option value="135">Waxing Gibbous</option>
                <option value="180">Full Moon</option>
                <option value="225">Waning Gibbous</option>
                <option value="270">Last Quarter</option>
                <option value="315">Waning Crescent</option>
              </select></label>
              <button type="button" onClick={() => { setSkyPhase(""); setSkySeason(""); setEclipseDemo(""); setTimelapse(0); setMoonPreviewDate(""); setMoonPreviewPhase(""); handlePreviewChange("auto"); }}>Reset</button>
            </div>
          )}
        </div>
      )}

      <div ref={copyRef} className="hero-copy" inert={!initialSceneReady}>
        <span className="eyebrow">{t("heroEyebrow")}</span>

        <h1 ref={titleRef} className="home-hero-title">
          <span>{t("heroTitleLine1")}</span>{" "}
          <span>{t("heroTitleLine2")}</span>
        </h1>

        <p>{t("heroDescription")}</p>
        <PortalClock previewDate={ENABLE_SCENE_TESTER ? sceneDate : ""} />
      </div>

      <div className="hero-art" aria-hidden="true" style={eclipseStyle}>
        {USE_ILLUSTRATED_LANDSCAPE ? (
          <>
            <Stars meteorActive={initialSceneReady && activeScene === "night"} />
            <Sun sun={sky?.sun} eclipse={sky?.solar} />
            <Moon moon={sky?.moon} eclipse={sky?.lunar} />
            {palette && <Clouds coverage={palette.clouds.coverage} daySeed={palette.clouds.daySeed} />}
            <div className="hero-landscape-illustration"><div className="hero-landscape-lighting" /><div className="hero-treehouse-light" /></div>
          </>
        ) : (
          <>
            <div className="sky-glow" />
            <div className="sky-horizon" />
    
            <Stars meteorActive={activeScene === "night"} />
            <Sun sun={sky?.sun} eclipse={sky?.solar} />
            <Moon moon={sky?.moon} eclipse={sky?.lunar} />
            {palette && <Clouds coverage={palette.clouds.coverage} daySeed={palette.clouds.daySeed} />}
    
            <div className="landscape">
              <LandscapeTerrain />
    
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
          </>
        )}
      </div>
      {!initialSceneReady && <div className="hero-scene-loading-status" role="status"><span>Loading scene</span></div>}
    </section>
  );
});
