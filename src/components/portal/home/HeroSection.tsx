/*
 * File Location: shivanyams/src/components/portal/home/HeroSection.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 23c0ce777e3814093c9f66bd3412e869f360adbc
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Existing eight animation components, clock and development-only tester retained. Pre-paint scene configuration unchanged. Two dictionary-backed title spans use container-responsive sizing with an observer to fit both lines after font/language/width changes. No truncation or new UI types/dependencies. Browser/build pending.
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
import { ENABLE_SCENE_TESTER, SCENE_PREVIEWS, SCENE_PREVIEW_STORAGE_KEY, getSceneTime, type SceneTime, type PreviewTime } from "./hero-scene-config";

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

export function HeroSection() {
  const { language } = usePortalLanguage();
  const titleRef = useRef<HTMLHeadingElement>(null);

  const t = (key: keyof typeof baseDictionary) =>
    getBaseText(key, language as Language);

  const [scene, setScene] = useState<{ time: SceneTime; preview: PreviewTime } | null>(null);
  const preview = scene?.preview ?? "auto";
  const [sceneTransitionsReady, setSceneTransitionsReady] = useState(false);

  const activeScene = scene ? (!ENABLE_SCENE_TESTER || preview === "auto" ? scene.time : preview) : null;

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
    const fit = () => {
      if (!active) return;
      title.style.removeProperty("--hero-title-fit");
      const available = title.clientWidth;
      const lines = Array.from(title.children);
      const widest = Math.max(0, ...lines.map(line => line.getBoundingClientRect().width));
      if (available > 0 && widest > available) {
        const size = parseFloat(getComputedStyle(title).fontSize);
        title.style.setProperty("--hero-title-fit", `${size * (available - 2) / widest}px`);
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(title);
    void document.fonts.ready.then(fit);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [language]);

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
    <section className={`hero home-scene-hero ${activeScene ? `scene-${activeScene}` : "scene-pending"}${sceneTransitionsReady ? " scene-transitions-ready" : ""}`}>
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

        <h1 ref={titleRef} className="home-hero-title">
          <span>{t("heroTitleLine1")}</span>{" "}
          <span>{t("heroTitleLine2")}</span>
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
