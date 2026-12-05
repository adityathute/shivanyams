/*
 * File Location: shivanyams/src/components/portal/home/HeroSection.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 0de7a9675e0dfb0b520db997e03f807a1fcba94e
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Original hero only. Eight app-local animation components (PortalClock, LandscapeTerrain, BanyanTree, GovernmentBuilding, Stars, Sun, Moon, Clouds), native select, zero new SDK/custom UI. Parser-time scene bootstrap and layout-effect fallback prevent displaying the daytime placeholder; visibility/pageshow resync preserves current-time behavior. Browser/build and legacy audit pending.
 */
"use client";

import "./../../../styles/legacy/components/portal/home/HeroSection.css";

import { PortalClock } from "../../animation/Clock/PortalClock";
import { useEffect, useLayoutEffect, useState } from "react";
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

function getSavedPreview(): PreviewTime {
  if (!ENABLE_SCENE_TESTER) return "auto";
  try {
    const value = window.localStorage.getItem(SCENE_PREVIEW_STORAGE_KEY);
    return isPreviewTime(value) ? value : "auto";
  } catch {
    return "auto";
  }
}

// Executed by the HTML parser on a full page load, before revealing the scene.
// All interpolated values are static app constants, never user-supplied code.
const SCENE_BOOTSTRAP = `(() => {
  const hero = document.currentScript?.closest(".home-scene-hero");
  if (!hero || !hero.classList.contains("scene-pending")) return;
  const [dawn, day, sunset, night] = ${JSON.stringify(SCENE_BOUNDARIES)};
  const hour = new Date().getHours();
  const time = hour >= dawn && hour < day ? "dawn"
    : hour >= day && hour < sunset ? "day"
    : hour >= sunset && hour < night ? "sunset" : "night";
  let preview = "auto";
  if (${ENABLE_SCENE_TESTER}) {
    try {
      const saved = window.localStorage.getItem(${JSON.stringify(SCENE_PREVIEW_STORAGE_KEY)});
      if (${JSON.stringify(SCENE_PREVIEWS)}.includes(saved)) preview = saved;
    } catch {}
  }
  const active = preview === "auto" ? time : preview;
  const select = hero.querySelector(".scene-tester select");
  if (select) select.value = preview;
  hero.classList.remove("scene-day", "scene-pending");
  hero.classList.add("scene-" + active);
})();`;

export function HeroSection() {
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

  // Layout effect also resolves client navigation or a blocked inline script before paint.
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
    <section className={`hero home-scene-hero scene-${activeScene}${scene ? "" : " scene-pending"}${sceneTransitionsReady ? " scene-transitions-ready" : ""}`} suppressHydrationWarning>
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
      <script dangerouslySetInnerHTML={{ __html: SCENE_BOOTSTRAP }} />
    </section>
  );
}
