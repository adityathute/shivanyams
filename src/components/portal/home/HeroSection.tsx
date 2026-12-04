/*
 * File Location: shivanyams/src/components/portal/home/HeroSection.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: b36e8aefafe6402daff4093db9ad13db43ca75fe
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Cleanup Pending. Homepage-only container layout and neutral initial scene preserve all eight custom components (PortalClock, LandscapeTerrain, BanyanTree, GovernmentBuilding, Stars, Sun, Moon, Clouds) and the existing native scene selector. No SDK UI additions. Existing animation artwork, time thresholds and translations unchanged. Paired HeroSection.css retains legacy shared styles; runtime and responsive browser verification pending.
 */
"use client";

import "./../../../styles/legacy/components/portal/home/HeroSection.css";

import { PortalClock } from "../../animation/Clock/PortalClock";
import { useEffect, useState } from "react";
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

function getSceneTime(): SceneTime {
  const hour = new Date().getHours();

  if (hour >= 5 && hour < 7) return "dawn";
  if (hour >= 7 && hour < 18) return "day";
  if (hour >= 18 && hour < 19) return "sunset";

  return "night";
}

const ENABLE_SCENE_TESTER = true; // Set to true to enable the scene tester dropdown for testing different scenes

export function HeroSection() {
  const { language } = usePortalLanguage();

  const t = (key: keyof typeof baseDictionary) =>
    getBaseText(key, language as Language);

  const [sceneTime, setSceneTime] = useState<SceneTime | null>(null);
  const [preview, setPreview] = useState<PreviewTime>("auto");

  const activeScene = preview === "auto" ? sceneTime : preview;

  useEffect(() => {
    const updateScene = () => {
      setSceneTime(getSceneTime());
    };

    updateScene();

    const interval = window.setInterval(updateScene, 60_000);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="home-hero-container">
      <section className={`hero home-hero scene-${activeScene ?? "pending"}`}>
        {ENABLE_SCENE_TESTER && (
          <div className="scene-tester">
            <select
              value={preview}
              onChange={(event) => setPreview(event.target.value as PreviewTime)}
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
            <br className="home-hero-title-break" />{" "}
            {t("heroTitleLine2")}
          </h1>

          <p>{t("heroDescription")}</p>
          <div className="home-hero-clock">
            <PortalClock />
          </div>
        </div>

        <div className="hero-art" aria-hidden="true">
          {activeScene && <>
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
              {activeScene === "dawn" && "Good morning"}
              {activeScene === "day" && "Have a great day"}
              {activeScene === "sunset" && "Good evening"}
              {activeScene === "night" && "Good night"}
            </div>
          </>}
        </div>
      </section>
    </div>
  );
}
