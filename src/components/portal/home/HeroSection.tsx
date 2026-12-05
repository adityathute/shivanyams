/*
 * File Location: shivanyams/src/components/portal/home/HeroSection.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 395677e0c56fa7299d27e3c14a3932e181cdb83a
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Original LegacyHeroSection restored as the active homepage hero by disabling V2 and V3 entry switches; all experimental code and assets retained, no CSS selectors or UI components added. Browser/build verification pending. Banyan V3 isolated preview adds one app-local Three.js/R3F scene component, reuses the seasonal environment calculation and existing tester CSS, and retains V2 and legacy renderer fallbacks. No new CSS selectors or SDK UI components in this change; original 20 V2 engines and assets retained but unmounted during preview. Full browser/build, UI inventory and legacy audit pending. Cliff artwork integration adds five transparent seasonal cliff textures with inspected normalized channel anchors, shared seasonal crossfade and lighting, shoreline-relative source and impact geometry, subtle animated water highlights over the baked waterfall, shared ripple/spray/mist placement and geometry guides. Static waterfall remains visible at zero custom intensity; dynamic effects alone are controlled. Final browser alignment and build pending. Mountain artwork integration uses the five committed transparent 3200 × 646 seasonal assets, adjacent-season alpha blending, shared lighting, an extended base behind the river, and centered peak-preserving responsive crop. Removes the old base/vegetation/snow composite and old mask from the active scene. All five images are loaded for accelerated seasonal playback; final browser alignment/build pending. Performance V2 consolidates live and accelerated frame scheduling into one RAF, gates hidden/offscreen rendering, handles reduced-motion preference changes, adds adaptive quality and bounded canvas resolution/particle counts, caches stable plant roots, and exposes sampled CPU frame timing and rendered FPS. Local dependency build, browser and device profiling pending. No assets/dependencies added. Composition V2 centralizes normalized mountain/waterfall/river/land/tree/habitat anchors, interpolates responsive placements, constrains the tree crown, keeps weather state consistent between isolated layers, clips fish ripples to water, defines stacking bands and adds eight native collapsible tester sections with live alignment guides. No final images replaced; browser/build and visual alignment pending. Wildlife & Insects V2 adds bounded procedural butterflies/bees visiting shared flower anchors, river dragonflies, independent night firefly glow and intermittent fish ripples; illustrative interpolated seasonal profiles with weather gates and eight native tester controls. Existing plant root formula extracted without changes. No new assets, CSS selectors, dependencies or animation loops; build/browser pending. Flowers & Small Plants V2 adds seeded foreground/riverbank clusters, four stylized flower types, solar-altitude opening, seasonal growth, moisture and independent wind movement, bounded mobile canvas density and eight native tester ranges. No new assets, CSS selectors, dependencies or animation loops. Ground geometry and artistic plant shapes provisional; build/browser pending. Banyan V2 adds a memoized procedural canvas tree with ground anchor, buttressed trunk, seeded foliage, aerial roots, wind response, wet bark and clipped directional shadow. Eight tester controls; evergreen density floor, provisional art and geometry. No new CSS selectors, image assets, dependencies or frame loops. Build/browser pending. Landscape & Grass V2 adds a memoized bounded canvas foreground, deterministic grass clusters and rocks, wet/dry soil and lighting, wind-bent blades, riverbank vegetation and seven native tester controls. Right foreground peninsula and bank are provisional, not final artwork; no new CSS selectors, dependencies or image assets. Build/browser pending. River V2 adds a memoized canvas with responsive temporary bank geometry, shared seasonal water and wind inputs, depth/clarity palette, independent astronomical glints, rain ripples, bank eddies and waterfall-aligned foam. Landscape reflection is a stylized ridge approximation, not a mirrored final texture. Seven native ranges; no new CSS selectors, assets or dependencies. Browser/build pending. Waterfall V2 adds one memoized canvas layer, shared gravity and spray equations, bounded independent streams, foam, mist and seven native tester sliders. Provisional cliff lip and curved channels use normalized responsive anchors, not final mountain/river geometry. Existing water physics preview remains separate. No new CSS selectors, dependencies or image assets. Build/browser verification pending. Water Physics V2 adds shared normalized water values, ballistic fall and spray helpers, analytic waves and rain ripples, seven native tester ranges and an isolated bounded canvas demonstration. No production river/waterfall artwork enabled, no CSS selectors or image assets added; stylized reflections and turbulence are not fluid dynamics or geometry-accurate reflections. Full browser/build pending. Seasonal Environment V2 extends the existing five-season profile and cyclic interpolation with normalized moisture, temperature, grass, canopy, flow and bloom values, manual profile override, five native property sliders and transition shaping using existing Scene Tester styles. Regional snow opacity is zero; existing mountain assets retained. Future landscape layers remain disabled. No new CSS, dependencies or image assets. Runtime build/browser and legacy audit pending. Atmospheric Lighting V2 adds one shared lighting calculation, continuous seasonal and weather exposure, moving cloud dimming, existing mountain texture-masked directional shading, shared lighting tokens and six native tester ranges. No new image assets or dependencies; directional shadows approximate a composite rather than terrain geometry. Full build/browser and legacy audit pending. Birds V2 adds one memoized decorative SVG field (18 bounded bird silhouettes, three flight depths), shared playback-clock animation, weather/wind/season activity, two native selects and four native ranges using existing tester styles; no new CSS selectors, image assets or dependencies. Older bird artwork remains fallback only; build/browser and full legacy audit pending. Wind V2 adds shared seasonal vector/gust simulation, altitude-dependent cloud drift and integrated fog/rain displacement, one native select, five native sliders and live tester readout; no new CSS selectors or assets (reuses tester styles). Existing per-layer wind sliders remain Auto-mode overrides; global Custom wind takes priority. Future landscape motion uses shared strength token; disabled artwork remains unmodified. Full runtime and legacy audit pending. Weather & Rain V2 adds one app-local memoized decorative canvas, three batched rain depths, bounded soft lightning glow, seasonal weather and two native selects with four ranges reusing existing tester styles; no new CSS selectors, packages or image assets. No audio or live weather API. Full browser/build and legacy audit pending. Atmospheric Fog & Mist V2 adds one memoized app-local decorative SVG component rendered in two depth planes, seven soft fog bands, one native mode select and five native range controls; reuses celestial-layer and Scene Tester styles, no new CSS selectors or assets. Composite mountain texture prevents separate depth occlusion inside the image; rear and front fog planes approximate atmospheric depth. Runtime and full legacy audit remain pending. Cloud V2 adds one memoized app-local SVG component (15 seeded formations, 3 altitude bands, no SDK equivalent), one native mode select, four native ranges and one lighting select using existing Scene Tester styles. No new stylesheet selectors or image assets. Full legacy UI/CSS audit and runtime verification remain pending. Meteor V2 replaces wall-clock random animation with single deterministic playback-relative meteor, approximate seasonal shower windows and cloud/moon visibility; Stars V2 enables independent deterministic shared star field, sidereal drift and seasonal visibility; Moon V2 extracts shared procedural lunar component and enables independent sky-space orbit with seasonal visibility; Solar V2 adds independent CSS Sun layer, reuses existing celestial spans and shared astronomy; Step 2 V2: sharper aligned WebP assets, contrast and calibrated lighting; dedicated three-image mountain stage with continuous snow and vegetation blending; Step 1 V2: five independent sky palettes, 90 precomputed solar profiles and 24 gradient stops; existing tester and unmounted artwork retained. Legacy hero retained as opt-out fallback. LifeHero and LifeArtwork remain 2 app-local components, reusing the original BanyanTree illustration (third app-local component in the active hero); foreground SVG fits without cropping, separate terrain SVG fills the same background. Raw render-time scripts removed; clock and scene DOM updates occur after hydration in layout effect. No new SDK components. Foreground tree painted last; sky uses illustrative opposed solar/full-moon arcs with twilight star visibility. Sky and foreground share fitted viewports with terrain between them; celestial arcs travel below terrain before visibility switches. Approximate local analytical celestial coordinates, procedural solar/lunar detail, 24 translated reflections and accelerated/manual tester added. Corrected fitted sky projection, event previews, IST clock consistency and React-owned message rendering; accelerated previews use frame scheduling. Full-width celestial layer, terrain-relative projection and tilted elliptical lunar terminator. Independent date-driven lunar illumination, earthshine, crater detail and three synodic-month previews added. Square celestial wrappers and explicit circular texture clips; movement and phases unchanged. Celestial orbit uses a single smooth semi-ellipse instead of tracking individual hill slopes. Unique body data selectors isolate active artwork from legacy scene CSS. Continuous cubic lunar terminator, muted lunar surface and minimal night-only halo/earthshine; larger mobile celestial discs. Simplified live hero to hourly translated heading, compact portal description and clock; aligned activity windows; original tree retained. Seeded starfield with independent twinkle timings and randomized night-only meteors selected from visible stars. Layered mountain silhouettes, clipped flowing water and larger fitted responsive artwork; human illustration removed. Altitude-driven solar limb colors and compact circular atmospheric halo; removed artificial surface speckles. Refined solar limb darkening and low-altitude atmospheric tint; circular geometry retained. Solar two-layer luminous bloom with brighter limb, independent of the Moon. Distinct rising/setting solar palettes driven by hour angle, with twilight sky scattering. Natural pale solar palettes with restrained chroma, smooth limb shading and retained luminous bloom. Solar SVG surface replaced with isolated CSS radial gradients, fixed near-white center and independent bloom. Elevation-driven twelve-stop atmosphere, directional terrain lighting, moon-phase illumination and river reflections. Step 1: isolated full-bleed scene stage, container-responsive content grid, smaller right-side tree placement; original astronomy and artwork retained. Step 2: detailed layered left mountain range, seeded rock and woodland detail, shared ridge/horizon geometry and reserved waterfall cliff. Step 3: layered waterfall on existing cliff, animated stream highlights, river-clipped ripples, mist and spray with scene-dependent colors. Step 4: river depth gradients, reflected mountain silhouettes, seamless perspective wave bands and moving celestial shimmer; retained waterfall outlet. Step 5: reuse BanyanTree with living-scene foliage detail, rooted aerial supports and twilight treehouse lighting. Step 6: seeded island ground, grass, stones and flowering plants with stable rounded positions and gentle sway. Step 7: eighteen elevation reference palettes with six vertical bands, sixteen continuous sky stops, localized twilight illumination and rounded lunar texture coordinates. Step 8: independent solar ellipse with seasonal culmination, smooth sub-horizon fading, near-horizon previews and layered pale solar bloom. Step 9: independent lunar ellipse, continuous phase clipping, lunar maria and altitude-dependent lighting, earthshine and halo. Step 10: panoramic layered cloud formations, independent drift, scene-dependent cloud shading and sunrise-enhanced valley mist between terrain layers. Step 11: seeded rounded starfield, varied stellar colors and magnitudes, moonlight-dependent visibility and randomized meteor launches with source restoration. Step 12: intermittent independent bird flights, wing and glide motion, daylight activity and shared vegetation wind strength. Step 13: cyclic regional seasonal palettes and seeded daily variation, including leap years, with vegetation, cloud, mist, flower and flow adjustments. Step 14: scoped multilingual typography, tabular clock with separate period, container-based date switching and adaptive text contrast backing. Step 15: memoized artwork, reused river tiles, cached geometry and horizon presets, rounded terrain positions, reduced redundant DOM writes, corrected reflection visibility and preview cleanup. Visual correction Step 1: shared simulated clock, annual/date/season previews, playback and layer isolation, no text backing. Full runtime/build verification and legacy migration pending.
 */
"use client";

import "./../../../styles/legacy/components/portal/home/HeroSection.css";

import { PortalClock } from "../../animation/Clock/PortalClock";
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import BanyanSceneV3, { type BanyanSeason } from "./BanyanSceneV3";
import type { ReactNode } from "react";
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
  enabled: false,
  cycleDurationDays: 1,
  updateIntervalMs: 1000,
  enableTester: ENABLE_SCENE_TESTER,
  // Rebuild the visual scene incrementally without removing the simulation.
  showSky: true,
  showMountains: true,
  showSun: true,
  showMoon: true,
  showStars: true,
  showMeteor: true,
  showClouds: true,
  showFog: true,
  showWeather: true,
  showWind: true,
  showBirds: true,
  showLighting: true,
  showEnvironment: true,
  showWaterPhysics: true,
  showWaterfall: true,
  showRiver: true,
  showLandscape: true,
  showBanyan: true,
  showPlants: true,
  showWildlife: true,
  showArtwork: false,
  showText: false,
} as const;


/** One normalized composition contract; final artwork can replace these provisional anchors. */
const LIFE_COMPOSITION={"breakpoints":[520,760],"mountains":{"mobileTop":0.38,"desktopTop":0.28,"bottom":0.86,"aspect":4.953560371517028},"falls":{"mobileX":0.38,"desktopX":0.285,"mobileTop":0.48,"desktopTop":0.41,"impact":0.8,"spanWidth":0.095,"spanHeight":0.12},"river":{"base":0.775,"levelRise":0.145,"wave1":0.011,"wave2":0.009},"land":{"base":1.1,"slope":0.27,"curve":1.7,"wave1":0.018,"wave2":0.012},"tree":{"mobileX":0.76,"desktopX":0.81,"groundOffset":0.022,"maxGround":0.978,"width":0.4,"height":0.48,"crown":0.67},"plants":{"start":0.48,"span":0.52},"wildlife":{"fishStart":0.08,"fishSpan":0.58,"fireflyStart":0.45,"fireflySpan":0.5}} as const;
// Equal depth values intentionally use DOM order within a visual band. Content remains at z=5; tester above it.
const LIFE_SCENE_DEPTH={celestial:0,mountains:1,water:2,foreground:3,atmosphere:4,content:5,guides:6} as const;
function lifeSceneLayout(w:number,h:number){
 const c=LIFE_COMPOSITION,t=lifeSmooth((w-c.breakpoints[0])/(c.breakpoints[1]-c.breakpoints[0]));
 const blend=(a:number,b:number)=>a+(b-a)*t;
 const mountainTop=h*blend(c.mountains.mobileTop,c.mountains.desktopTop);
 const mountainHeight=Math.max(1,h*c.mountains.bottom-mountainTop);
 return {mountainTop,mountainHeight,fallX:w*blend(c.falls.mobileX,c.falls.desktopX),fallTop:h*blend(c.falls.mobileTop,c.falls.desktopTop),fallBottom:h*c.falls.impact,treeX:w*blend(c.tree.mobileX,c.tree.desktopX)};
}
type LifeGeometryPreview="off"|"anchors"|"full";

type LifeQuality="battery"|"low"|"medium"|"high"|"ultra";
type LifeQualityMode="auto"|LifeQuality;
const LIFE_QUALITY_ORDER:readonly LifeQuality[]=["battery","low","medium","high","ultra"];
const LIFE_QUALITY:Record<LifeQuality,{fps:number;dpr:number;detail:number}>={battery:{fps:15,dpr:.75,detail:.35},low:{fps:20,dpr:1,detail:.55},medium:{fps:30,dpr:1.25,detail:.78},high:{fps:30,dpr:1.5,detail:1},ultra:{fps:60,dpr:2,detail:1}};
const LIFE_QUALITY_LABELS:Record<LifeQuality,string>={battery:"Battery Saver",low:"Low",medium:"Medium",high:"High",ultra:"Ultra"};
function lifeInitialQuality(width:number,cores:number):LifeQuality{return width<620||cores<=4?"medium":"high";}
function lifeQualityBudget(width:number,height:number,dpr:number,quality:LifeQuality){
 return Math.min(Math.max(.1,dpr),LIFE_QUALITY[quality].dpr,Math.sqrt(1500000/Math.max(1,width*height)));
}
function lifeQualityNext(quality:LifeQuality,ceiling:LifeQuality,cost:number,fps:number,goodWindows:number):LifeQuality{
 const i=LIFE_QUALITY_ORDER.indexOf(quality),max=LIFE_QUALITY_ORDER.indexOf(ceiling),target=LIFE_QUALITY[quality].fps;
 if((cost>1000/target*.78||fps<target*.72)&&i>0)return LIFE_QUALITY_ORDER[i-1];
 if(goodWindows>=5&&cost<1000/target*.32&&fps>=target*.90&&i<max)return LIFE_QUALITY_ORDER[i+1];
 return quality;
}
function lifeFrameDue(now:number,last:number,fps:number){return last===0||now-last>=1000/fps-2;}
type LifePerformanceState={mode:LifeQualityMode;quality:LifeQuality;ceiling:LifeQuality;reduced:boolean;goodWindows:number;width:number;height:number;deviceDpr:number};
const LIFE_PERFORMANCE_STATES=new WeakMap<HTMLElement,LifePerformanceState>();
function configureLifePerformance(hero:HTMLElement,mode:LifeQualityMode,reduced:boolean){
 const width=Math.max(1,hero.clientWidth),height=Math.max(1,hero.clientHeight),deviceDpr=window.devicePixelRatio||1;
 const ceiling=lifeInitialQuality(width,navigator.hardwareConcurrency||8);
 let state=LIFE_PERFORMANCE_STATES.get(hero);
 if(!state||state.mode!==mode){
   state={mode,quality:mode==="auto"?ceiling:mode,ceiling,reduced,goodWindows:0,width,height,deviceDpr};LIFE_PERFORMANCE_STATES.set(hero,state);
 }else{
   if(mode==="auto"&&LIFE_QUALITY_ORDER.indexOf(state.quality)>LIFE_QUALITY_ORDER.indexOf(ceiling))state.quality=ceiling;
   state.ceiling=ceiling;state.reduced=reduced;state.width=width;state.height=height;state.deviceDpr=deviceDpr;
 }
 return state;
}
function lifeRenderProfile(hero:HTMLElement){
 return LIFE_PERFORMANCE_STATES.get(hero)??configureLifePerformance(hero,"auto",window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}
function lifeReducedMotion(hero:HTMLElement){return lifeRenderProfile(hero).reduced;}
function lifeCanvasDpr(hero:HTMLElement){
 const p=lifeRenderProfile(hero);return lifeQualityBudget(p.width,p.height,p.deviceDpr,p.quality);
}
function lifeDetailCount(hero:HTMLElement,count:number){return Math.max(1,Math.round(count*LIFE_QUALITY[lifeRenderProfile(hero).quality].detail));}
function lifePerformanceDiagnostics(hero:HTMLElement,fps:number,cost:number,status:string){
 const node=hero.querySelector(".life-tester-performance");if(!node)return;
 const p=lifeRenderProfile(hero),canvases=hero.querySelectorAll("canvas").length;
 const active=hero.querySelectorAll(":scope > .life-celestial-layer, :scope > .life-stars-stage, :scope > .life-meteor-stage, :scope > .life-mountains-stage").length-(hero.querySelector("[data-life-geometry-guides]")?1:0);
 const text=`${p.reduced?"Reduced Motion":LIFE_QUALITY_LABELS[p.quality]} · Target ${p.reduced?"Static":LIFE_QUALITY[p.quality].fps+" FPS"} · Current ${fps.toFixed(1)} FPS · CPU frame ${cost.toFixed(1)} ms · ${canvases} canvases · ${active} mounted visual layers · DPR ${p.deviceDpr.toFixed(2)} (canvas ${lifeCanvasDpr(hero).toFixed(2)}) · ${status}`;
 if(node.textContent!==text)node.textContent=text;
}


const LIFE_PREVIEWS = ["auto", "dawn", "sunrise", "morning", "day", "afternoon", "evening", "sunset", "night", "slow", "medium", "preview", "daily30", "fast", "instant", "manual", "lunar10", "lunarSlow", "lunarMinute", "lunarFast", "year60", "year30", "year10", "year5", "year1", "date", "season"] as const;
const LIFE_SPEEDS: Partial<Record<LifePreview, number>> = { slow: 600000, medium: 300000, preview: 60000, daily30: 30000, fast: 10000, instant: 1000, lunar10: 600000, lunarSlow: 300000, lunarMinute: 60000, lunarFast: 10000, year60:3600000, year30:1800000, year10:600000, year5:300000, year1:60000 };
const LIFE_LUNAR_DAYS = 29.530588853; // mean synodic month; actual elongation is calculated below
// Hourly headings are grouped by rest, meditation, learning, care and reflection.
const LIFE_MESSAGES = [
  [
    "Let silence bring peace.",
    "शांततेत सुख शोधा.",
    "मौन में शांति खोजें।"
  ],
  [
    "Rest and renew.",
    "विश्रांती घ्या, ताजेतवाने व्हा.",
    "विश्राम करें, तरोताज़ा हों।"
  ],
  [
    "Let your mind rest.",
    "मनाला विश्रांती द्या.",
    "मन को विश्राम दें।"
  ],
  [
    "Find peace within.",
    "स्वतःमध्ये शांतता शोधा.",
    "अपने भीतर शांति खोजें।"
  ],
  [
    "Begin with calm.",
    "शांततेने सुरुवात करा.",
    "शांति से शुरुआत करें।"
  ],
  [
    "Welcome a new day.",
    "नव्या दिवसाचे स्वागत करा.",
    "नए दिन का स्वागत करें।"
  ],
  [
    "Every day is a new beginning.",
    "प्रत्येक दिवस नवी सुरुवात आहे.",
    "हर दिन एक नई शुरुआत है।"
  ],
  [
    "A calm mind sees clearly.",
    "शांत मनाला स्पष्टता मिळते.",
    "शांत मन स्पष्ट सोचता है।"
  ],
  [
    "Small steps, steady growth.",
    "छोटी पावले, निरंतर प्रगती.",
    "छोटे कदम, निरंतर प्रगति।"
  ],
  [
    "Stay curious, keep learning.",
    "जिज्ञासू राहा, शिकत राहा.",
    "जिज्ञासु रहें, सीखते रहें।"
  ],
  [
    "Learn something new today.",
    "आज काहीतरी नवीन शिका.",
    "आज कुछ नया सीखें।"
  ],
  [
    "Knowledge grows when shared.",
    "ज्ञान वाटल्याने वाढते.",
    "ज्ञान बाँटने से बढ़ता है।"
  ],
  [
    "Knowledge leads to growth.",
    "ज्ञानातून प्रगती होते.",
    "ज्ञान से प्रगति होती है।"
  ],
  [
    "Learn with patience.",
    "संयमाने शिका.",
    "धैर्य से सीखें।"
  ],
  [
    "Care for nature.",
    "निसर्गाची काळजी घ्या.",
    "प्रकृति का ध्यान रखें।"
  ],
  [
    "Let kindness grow.",
    "दयाळूपणा वाढवा.",
    "दयालुता बढ़ाएँ।"
  ],
  [
    "Nurture life, nurture hope.",
    "जीवन जपा, आशा वाढवा.",
    "जीवन सँवारें, आशा बढ़ाएँ।"
  ],
  [
    "Small acts of kindness matter.",
    "छोटी मदतही महत्त्वाची असते.",
    "छोटी मदद भी मायने रखती है।"
  ],
  [
    "Reflect, learn and grow.",
    "चिंतन करा, शिका आणि वाढा.",
    "चिंतन करें, सीखें और बढ़ें।"
  ],
  [
    "Be grateful for today.",
    "आजच्या दिवसाबद्दल कृतज्ञ राहा.",
    "आज के लिए आभारी रहें।"
  ],
  [
    "Enjoy the evening calm.",
    "संध्याकाळची शांतता अनुभवा.",
    "शाम की शांति का आनंद लें।"
  ],
  [
    "Let go of today's worries.",
    "आजच्या चिंता सोडून द्या.",
    "आज की चिंताएँ छोड़ दें।"
  ],
  [
    "Rest your mind.",
    "मनाला विश्रांती द्या.",
    "मन को विश्राम दें।"
  ],
  [
    "Tomorrow brings new hope.",
    "उद्या नवी आशा घेऊन येईल.",
    "कल नई आशा लेकर आएगा।"
  ]
] as const;

// Configurable central Maharashtra reference, no geolocation permission.
const LIFE_OBSERVER = { latitude: 19.75, longitude: 75.71, utcOffsetHours: 5.5 } as const;

// Low-precision analytical solar/lunar orbit. Coordinates are approximate,
// with major lunar perturbations; intended for illustration, not navigation.
function lifeAstronomy(date: Date) {
  const d = date.getTime() / 86400000 - 10956;
  const rad = Math.PI / 180;
  const sin = (v: number) => Math.sin(v * rad);
  const cos = (v: number) => Math.cos(v * rad);
  const norm = (v: number) => ((v % 360) + 360) % 360;
  const atan = (y: number, x: number) => Math.atan2(y, x) / rad;
  const eps = 23.4393 - 3.563e-7 * d;
  const sm = norm(356.0470 + .9856002585 * d);
  const sw = 282.9404 + 4.70935e-5 * d;
  const sl = norm(sm + sw + 1.915 * sin(sm) + .020 * sin(2 * sm));
  const node = norm(125.1228 - .0529538083 * d);
  const peri = norm(318.0634 + .1643573223 * d);
  const mm = norm(115.3654 + 13.0649929509 * d);
  const eccentric = .0549;
  const e = mm + eccentric / rad * sin(mm) * (1 + eccentric * cos(mm));
  const v = atan(Math.sqrt(1-eccentric*eccentric)*sin(e), cos(e)-eccentric);
  const u = v + peri;
  let lon = norm(atan(sin(node)*cos(u)+cos(node)*sin(u)*cos(5.1454),cos(node)*cos(u)-sin(node)*sin(u)*cos(5.1454)));
  let lat = Math.asin(sin(u)*sin(5.1454))/rad;
  const lm = norm(node + peri + mm), elong = norm(lm - (sm + sw)), f = norm(lm - node);
  lon += -1.274*sin(mm-2*elong)+.658*sin(2*elong)-.186*sin(sm)-.059*sin(2*mm-2*elong)-.057*sin(mm-2*elong+sm)+.053*sin(mm+2*elong)+.046*sin(2*elong-sm)+.041*sin(mm-sm)-.035*sin(elong)-.031*sin(mm+sm)-.015*sin(2*f-2*elong)+.011*sin(mm-4*elong);
  lat += -.173*sin(f-2*elong)-.055*sin(mm-f-2*elong)-.046*sin(mm+f-2*elong)+.033*sin(f+2*elong)+.017*sin(2*mm+f);
  const lst = norm(280.46061837 + 360.98564736629*(d-1.5) + LIFE_OBSERVER.longitude);
  const horizontal = (l: number, b: number) => {
    const x=cos(l)*cos(b), y=sin(l)*cos(b)*cos(eps)-sin(b)*sin(eps), z=sin(l)*cos(b)*sin(eps)+sin(b)*cos(eps);
    const ra=atan(y,x), dec=Math.asin(z)/rad, ha=norm(lst-ra+180)-180;
    const p=LIFE_OBSERVER.latitude;
    const altitude=Math.asin(sin(p)*sin(dec)+cos(p)*cos(dec)*cos(ha))/rad;
    return { altitude, hourAngle: ha, declination: dec };
  };
  const sun=horizontal(sl,0), moon=horizontal(lon,lat);
  return { sun, moon, phaseCos: Math.max(-1,Math.min(1,cos(lat)*cos(lon-sl))) };
}

type LifePreview = (typeof LIFE_PREVIEWS)[number];
type LifeRGB = readonly [number, number, number];
type LifeAtmosphereAnchor = readonly [number, LifeRGB, LifeRGB, LifeRGB, LifeRGB, LifeRGB, LifeRGB];
const LIFE_ATMOSPHERE: readonly LifeAtmosphereAnchor[] = [
  [-90,[3,8,23],[6,13,32],[10,20,44],[15,28,56],[22,37,67],[29,46,78]],
  [-24,[4,9,25],[7,15,35],[11,22,47],[17,31,60],[24,41,73],[32,51,84]],
  [-18,[7,14,35],[12,22,51],[20,33,66],[32,47,84],[49,62,101],[65,76,113]],
  [-15,[11,22,50],[21,35,72],[35,51,96],[57,70,118],[85,89,135],[113,108,147]],
  [-12,[18,34,75],[32,51,101],[55,73,128],[90,99,152],[137,130,169],[170,148,173]],
  [-9,[28,48,102],[46,72,130],[79,102,158],[127,138,184],[181,170,197],[217,180,184]],
  [-6,[42,70,133],[66,101,164],[105,140,191],[159,175,215],[219,191,207],[250,198,172]],
  [-3,[53,91,161],[81,126,191],[125,162,214],[179,194,231],[233,212,218],[255,218,174]],
  [0,[60,113,184],[90,147,213],[135,182,232],[186,211,241],[235,224,224],[255,232,190]],
  [3,[61,126,198],[91,157,224],[135,191,239],[185,219,248],[229,233,237],[255,241,214]],
  [6,[58,135,210],[87,165,231],[132,198,244],[181,224,249],[220,238,247],[249,245,230]],
  [10,[52,139,217],[83,168,235],[127,198,247],[177,224,251],[216,239,250],[243,247,245]],
  [18,[42,135,216],[74,165,235],[119,196,247],[169,222,252],[211,239,252],[239,247,252]],
  [30,[34,127,211],[65,158,232],[109,191,245],[160,220,252],[204,237,252],[234,246,253]],
  [45,[29,119,204],[57,150,227],[101,186,243],[152,216,251],[198,234,252],[231,245,253]],
  [60,[25,112,199],[50,144,223],[93,181,241],[145,213,250],[193,232,252],[228,243,253]],
  [75,[23,108,196],[46,140,221],[89,178,240],[141,211,250],[190,231,252],[226,242,253]],
  [90,[21,105,193],[44,138,219],[87,176,239],[139,210,249],[188,230,251],[224,241,252]],
];
const LIFE_SKY_STOPS = 24;
const LIFE_SKY_PALETTES = {
  winter: {night:[[5,13,34],[69,86,109]], dawn:[[75,102,154],[222,211,200]], day:[[101,149,200],[234,240,245]], sunset:[243,211,178], glow:[235,204,180]},
  spring: {night:[[5,10,32],[40,63,96]], dawn:[[65,102,169],[255,218,184]], day:[[54,140,222],[228,243,252]], sunset:[255,209,160], glow:[255,181,133]},
  summer: {night:[[8,12,32],[83,70,91]], dawn:[[57,91,165],[255,205,139]], day:[[8,105,197],[249,237,206]], sunset:[255,192,99], glow:[255,145,79]},
  monsoon: {night:[[16,23,34],[61,72,86]], dawn:[[68,81,107],[178,177,188]], day:[[83,107,135],[197,208,214]], sunset:[201,174,161], glow:[191,158,143]},
  "post-monsoon": {night:[[2,9,28],[41,59,88]], dawn:[[56,96,168],[255,224,188]], day:[[22,122,203],[222,244,250]], sunset:[255,206,155], glow:[255,166,113]},
} as const;
type LifeSkySeason = keyof typeof LIFE_SKY_PALETTES;
const LIFE_MOUNTAIN_SEASONS:readonly LifeSkySeason[]=["winter","spring","summer","monsoon","post-monsoon"];
function lifeMountainWeights(from:LifeSkySeason,to:LifeSkySeason,blend:number){
 const t=lifeClamp(blend);
 return LIFE_MOUNTAIN_SEASONS.map(season=>from===to?Number(season===from):(season===from?1-t:season===to?t:0));
}
const LifeMountainField=memo(function LifeMountainField(){
 return <div className="life-mountains-stage" style={{top:"var(--life-composition-mountain-top,28%)",height:"var(--life-composition-mountain-height,58%)",maxHeight:"none",zIndex:LIFE_SCENE_DEPTH.mountains}} aria-hidden="true">
   <div className="life-mountains-composite">
     {LIFE_MOUNTAIN_SEASONS.map(season=>{
       const asset=`url("/mountains/mountains-${season}.webp")`;
       return <div key={season} className="life-mountains-season" style={{backgroundImage:asset,opacity:`var(--life-mountain-season-${season},${season==="spring"?1:0})`}}>
         {LIFE_ENGINE_CONFIG.showLighting&&<div className="life-mountains-season-shade" style={{maskImage:asset}}/>}
       </div>;
     })}
   </div>
 </div>;
});
const LIFE_SKY_BANDS = [0,.16,.34,.55,.78,1] as const;
const lifeClamp = (value: number) => Math.max(0,Math.min(1,value));
const lifeSmooth = (value: number) => { const t=lifeClamp(value); return t*t*(3-2*t); };
function lifeBlend(a: LifeRGB,b: LifeRGB,t: number): LifeRGB {
  return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
}
function lifeRgb(value: LifeRGB) {
  return "rgb("+value.map(channel=>Math.round(Math.max(0,Math.min(255,channel)))).join(",")+")";
}
// Illustrative central Maharashtra seasons, not a live weather forecast.
// Cyclic interpolation uses a normalized calendar year, including leap years.
// Daily seeded variation is interpolated at midnight to avoid abrupt changes.
const LIFE_SEASONS = [
  {
    "day": 14,
    "name": "winter",
    "green": 0.48,
    "water": 0.46,
    "cloud": 0.25,
    "mist": 0.78,
    "wind": 0.3,
    "flowers": 0.36,
    "moisture": 0.39,
    "temperature": 0.3,
    "birds": 0.78
  },
  {
    "day": 75,
    "name": "spring",
    "green": 0.72,
    "water": 0.4,
    "cloud": 0.22,
    "mist": 0.25,
    "wind": 0.46,
    "flowers": 0.94,
    "moisture": 0.45,
    "temperature": 0.58,
    "birds": 1
  },
  {
    "day": 135,
    "name": "summer",
    "green": 0.22,
    "water": 0.19,
    "cloud": 0.18,
    "mist": 0.12,
    "wind": 0.52,
    "flowers": 0.2,
    "moisture": 0.13,
    "temperature": 0.95,
    "birds": 0.72
  },
  {
    "day": 215,
    "name": "monsoon",
    "green": 1,
    "water": 1,
    "cloud": 0.94,
    "mist": 0.85,
    "wind": 0.9,
    "flowers": 0.55,
    "moisture": 1,
    "temperature": 0.57,
    "birds": 0.6
  },
  {
    "day": 290,
    "name": "post-monsoon",
    "green": 0.87,
    "water": 0.73,
    "cloud": 0.39,
    "mist": 0.46,
    "wind": 0.4,
    "flowers": 0.78,
    "moisture": 0.74,
    "temperature": 0.6,
    "birds": 0.94
  }
] as const;
type LifeEnvironmentOptions={manual:boolean;profile:LifeSkySeason;green:number;water:number;flowers:number;moisture:number;temperature:number;transition:number};
function lifeEnvironmentPreset(profile:LifeSkySeason){
 const p=LIFE_SEASONS.find(item=>item.name===profile)??LIFE_SEASONS[1];
 return {profile:p.name,green:p.green,water:p.water,flowers:p.flowers,moisture:p.moisture,temperature:p.temperature};
}
const LIFE_ENVIRONMENT_OPTIONS:LifeEnvironmentOptions={manual:false,...lifeEnvironmentPreset("spring"),transition:.5};
function lifeSeasonBlend(value:number,transition:number){
 const width=1.5-lifeClamp(transition);
 const t=lifeClamp(value);
 const shaped=t<.5?.5*Math.pow(t*2,1/width):1-.5*Math.pow((1-t)*2,1/width);
 return lifeSmooth(shaped);
}
function lifeEnvironmentDerived(green:number,water:number,flowers:number,moisture:number,temperature:number){
 return {grass:lifeClamp(green*.72+moisture*.28),leaves:lifeClamp(.24+.58*green+.18*moisture),flow:lifeClamp(water*.82+moisture*.18),bloom:lifeClamp(flowers*(.65+.35*moisture)),humidity:lifeClamp(.18+.68*moisture+.14*(1-temperature)),dryness:lifeClamp((1-moisture)*(.55+.45*temperature)),snow:0};
}
function lifeSeason(date:Date,options:LifeEnvironmentOptions=LIFE_ENVIRONMENT_OPTIONS){
 const local=new Date(date.getTime()+LIFE_OBSERVER.utcOffsetHours*3600000);
 const year=local.getUTCFullYear();
 const start=Date.UTC(year,0,1),end=Date.UTC(year+1,0,1);
 const day=(local.getTime()-start)/(end-start)*365;
 const nextIndex=LIFE_SEASONS.findIndex(p=>p.day>day);
 const next=nextIndex<0?0:nextIndex;
 const previous=(next+LIFE_SEASONS.length-1)%LIFE_SEASONS.length;
 const selected=LIFE_SEASONS.find(p=>p.name===options.profile)??LIFE_SEASONS[1];
 const a=options.manual?selected:LIFE_SEASONS[previous],b=options.manual?selected:LIFE_SEASONS[next];
 const left=a.day-(day<a.day?365:0),right=b.day+(b.day<=left?365:0);
 const t=options.manual?0:lifeSeasonBlend((day-left)/(right-left),options.transition);
 const ordinal=local.getTime()/86400000,integer=Math.floor(ordinal);
 const hash=(n:number,salt:number)=>{
   let v=Math.imul(n^salt,0x45d9f3b);
   v=Math.imul(v^(v>>>16),0x45d9f3b);
   return ((v^(v>>>16))>>>0)/4294967295;
 };
 const daily=(salt:number)=>hash(integer,salt)+(hash(integer+1,salt)-hash(integer,salt))*lifeSmooth(ordinal-integer);
 const value=(key:"green"|"water"|"cloud"|"mist"|"wind"|"flowers"|"moisture"|"temperature"|"birds",salt:number,spread:number)=>lifeClamp(a[key]+(b[key]-a[key])*t+(options.manual?0:(daily(salt)-.5)*spread));
 const green=options.manual?lifeClamp(options.green):value("green",173,.14);
 const water=options.manual?lifeClamp(options.water):value("water",283,.15);
 const flowers=options.manual?lifeClamp(options.flowers):value("flowers",691,.12);
 const moisture=options.manual?lifeClamp(options.moisture):value("moisture",271,.10);
 const temperature=options.manual?lifeClamp(options.temperature):value("temperature",719,.08);
 return {name:t<.5?a.name:b.name,skyFrom:a.name,skyTo:b.name,skyBlend:t,green,water,flowers,moisture,temperature,
   cloud:value("cloud",391,.18),mist:value("mist",487,.17),wind:value("wind",593,.20),birds:value("birds",659,.05),
   ...lifeEnvironmentDerived(green,water,flowers,moisture,temperature)};
}


// Build the 5 × 18 solar-altitude profiles once at module initialization.
// Intermediate colors preserve the altitude-dependent curvature of the reference palette.
function lifeBuildSkyProfiles(name: LifeSkySeason) {
  const palette=LIFE_SKY_PALETTES[name];
  return LIFE_ATMOSPHERE.map(anchor=>{
    const altitude=anchor[0];
    const twilight=lifeSmooth((altitude+18)/18);
    const daylight=lifeSmooth((altitude+2)/32);
    const top=lifeBlend(lifeBlend(palette.night[0],palette.dawn[0],twilight),palette.day[0],daylight);
    const bottom=lifeBlend(lifeBlend(palette.night[1],palette.dawn[1],twilight),palette.day[1],daylight);
    const bands=LIFE_SKY_BANDS.map((y,i)=>{
      const base=anchor[i+1] as LifeRGB;
      const linear=lifeBlend(anchor[1],anchor[6],y);
      const target=lifeBlend(top,bottom,y);
      return [
        lifeClamp((target[0]+(base[0]-linear[0])*.55)/255)*255,
        lifeClamp((target[1]+(base[1]-linear[1])*.55)/255)*255,
        lifeClamp((target[2]+(base[2]-linear[2])*.55)/255)*255,
      ] as LifeRGB;
    });
    return bands;
  });
}
const LIFE_SKY_PROFILES = {
  winter:lifeBuildSkyProfiles("winter"),
  spring:lifeBuildSkyProfiles("spring"),
  summer:lifeBuildSkyProfiles("summer"),
  monsoon:lifeBuildSkyProfiles("monsoon"),
  "post-monsoon":lifeBuildSkyProfiles("post-monsoon"),
};

function lifeAtmosphere(altitude: number, hourAngle: number, moonAltitude: number, illuminated: number, date: Date,environmentOptions:LifeEnvironmentOptions=LIFE_ENVIRONMENT_OPTIONS) {
  let index=0;
  while(index<LIFE_ATMOSPHERE.length-2 && altitude>LIFE_ATMOSPHERE[index+1][0]) index++;
  const a=LIFE_ATMOSPHERE[index],b=LIFE_ATMOSPHERE[index+1];
  const blend=lifeClamp((altitude-a[0])/(b[0]-a[0]));
  const evening=lifeSmooth((hourAngle+12)/24);
  const twilight=lifeSmooth((altitude+18)/15)*(1-lifeSmooth((altitude-3)/25));
  const moonlight=lifeSmooth((moonAltitude+2)/35)*lifeClamp(illuminated)*(1-lifeSmooth((altitude+15)/12));
  const season=lifeSeason(date,environmentOptions);
  const warm=lifeBlend([255,235,201],[255,203,180],evening);
  const belt=lifeBlend([184,186,215],[209,161,186],evening);
  const from=LIFE_SKY_PROFILES[season.skyFrom],to=LIFE_SKY_PROFILES[season.skyTo];
  const seasonalSunset=lifeBlend(LIFE_SKY_PALETTES[season.skyFrom].sunset,LIFE_SKY_PALETTES[season.skyTo].sunset,season.skyBlend);
  const seasonalGlow=lifeBlend(LIFE_SKY_PALETTES[season.skyFrom].glow,LIFE_SKY_PALETTES[season.skyTo].glow,season.skyBlend);
  const profile=LIFE_SKY_BANDS.map((_,i)=>lifeBlend(lifeBlend(from[index][i],from[index+1][i],blend),lifeBlend(to[index][i],to[index+1][i],blend),season.skyBlend));
  const sky=Array.from({length:LIFE_SKY_STOPS},(_,i)=>{
    const y=i/(LIFE_SKY_STOPS-1);
    let band=0;
    while(band<LIFE_SKY_BANDS.length-2 && y>LIFE_SKY_BANDS[band+1]) band++;
    const base=lifeBlend(profile[band],profile[band+1],(y-LIFE_SKY_BANDS[band])/(LIFE_SKY_BANDS[band+1]-LIFE_SKY_BANDS[band]));
    const duskBelt=Math.exp(-Math.pow((y-.66)/.24,2))*twilight*(.05+.12*evening);
    const colored=lifeBlend(base,belt,duskBelt);
    const sunset=lifeBlend(colored,seasonalSunset,twilight*evening*Math.pow(y,2.5)*.65);
    const weather=lifeBlend(sunset,[141,157,175],lifeSmooth((season.cloud-.7)/.3)*lifeSmooth((altitude+4)/25)*.12);
    return lifeBlend(weather,[104,132,166],moonlight*(.025+.10*y));
  });
  const light=lifeSmooth((altitude+8)/25);
  const surface=(night: LifeRGB, day: LifeRGB, warmth: number, lunar: number)=>
    lifeRgb(lifeBlend(lifeBlend(lifeBlend(night,day,light),warm,twilight*warmth),[115,144,172],moonlight*lunar));
  const horizonGlow=twilight*(.22+.30*evening)*(1-.65*season.cloud);
  const horizonColor=lifeBlend(lifeBlend([255,224,174],seasonalGlow,.6),seasonalGlow,evening);
  const horizonX=50+46*Math.sin(hourAngle*Math.PI/180);
  return {sky,twilight,moonlight,warm,light,surface,evening,horizonGlow,horizonColor,horizonX,season};
}

function isLifePreview(value: string | null): value is LifePreview {
  return LIFE_PREVIEWS.some(mode => mode === value);
}

// Paint the scene and isolated clock nodes only after React hydration.
function lifeSolarPosition(hourAngle: number, declination: number, latitude: number) {
  const rad=Math.PI/180;
  const limit=Math.acos(lifeClampSigned(-Math.tan(latitude*rad)*Math.tan(declination*rad)))/rad;
  const t=lifeClamp((hourAngle+limit)/(2*Math.max(1,limit)));
  const altitude=Math.asin(lifeClampSigned(Math.sin(latitude*rad)*Math.sin(declination*rad)+Math.cos(latitude*rad)*Math.cos(declination*rad)*Math.cos(hourAngle*rad)))/rad;
  // Fixed artistic horizon, altitude-driven height; no dependency on old terrain geometry.
  return {x:8+84*t,y:61-49*Math.sin(altitude*rad)};
}
function lifeClampSigned(value: number) { return Math.max(-1,Math.min(1,value)); }

function lifeLunarPhasePath(phaseCos: number, r = 16) {
  const phase=lifeClampSigned(phaseCos);
  const k=r*.5522847498307936,q=k*phase;
  return `M0 -${r} C${k} -${r} ${r} -${k} ${r} 0 C${r} ${k} ${k} ${r} 0 ${r} C${q} ${r} ${r*phase} ${k} ${r*phase} 0 C${r*phase} -${k} ${q} -${r} 0 -${r} Z`;
}
function lifeLunarPosition(hourAngle: number, declination: number, latitude: number) {
  // Independent lunar hour angle and declination, projected into the same sky as the Sun.
  return lifeSolarPosition(hourAngle,declination,latitude);
}
function lifeLunarLighting(altitude: number, illuminated: number, daylight: number, cloud: number) {
  const visibility=lifeSmooth((altitude+.8)/1.6)*(1-.60*lifeSmooth((cloud-.25)/.70));
  const night=1-lifeClamp(daylight);
  const phase=lifeClamp(illuminated);
  const elevation=lifeSmooth((altitude+1)/35);
  return {
    opacity:visibility*(night+(1-night)*(.22+.38*phase)),
    glow:night*Math.pow(phase,1.5)*elevation*.85,
    earthshine:night*(1-phase)*(.025+.065*phase),
    scale:1+.06*(1-lifeSmooth(altitude/25)),
    warmth:1-lifeSmooth((altitude+2)/22),
  };
}

function lifeTextPalette(sky: LifeRGB) {
  const luminance=sky.map(v=>{const x=v/255;return x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4);}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
  return luminance<.23?"#ffffff":"#101536";
}

const LIFE_LAYERS=["all","sky","sun","moon","clouds","mountains","waterfall","ground","tree","river","birds","stars","meteor","fog","weather","water-physics","plants","wildlife"] as const;
type LifeLayer=(typeof LIFE_LAYERS)[number];
const LIFE_SEASON_DATES={spring:"03-15",summer:"05-15",monsoon:"08-01",autumn:"10-20",winter:"01-15"} as const;
const LIFE_SEASON_LABELS={spring:"Spring",summer:"Summer",monsoon:"Monsoon",autumn:"Post-monsoon",winter:"Winter"} as const;
const LIFE_TESTER_MODES=["auto","daily","seasonal","annual","lunar","manual"] as const;
type LifeTesterMode=(typeof LIFE_TESTER_MODES)[number];
const LIFE_DAILY_PRESETS=[["cycle","Full Day"],["dawn","Dawn"],["sunrise","Sunrise"],["morning","Morning"],["day","Midday"],["afternoon","Afternoon"],["evening","Evening"],["sunset","Sunset"],["night","Night"],["manual","Custom Time"]] as const;
type LifeDailyPreset=(typeof LIFE_DAILY_PRESETS)[number][0];
const LIFE_TESTER_SPEEDS={
  daily:[["slow","10 Minutes"],["medium","5 Minutes"],["preview","1 Minute"],["daily30","30 Seconds"],["fast","10 Seconds"],["instant","1 Second"]],
  annual:[["year60","60 Minutes"],["year30","30 Minutes"],["year10","10 Minutes"],["year5","5 Minutes"],["year1","1 Minute"]],
  lunar:[["lunar10","10 Minutes"],["lunarSlow","5 Minutes"],["lunarMinute","1 Minute"],["lunarFast","10 Seconds"]],
} as const;
const LIFE_TESTER_LAYER_LABELS=["All Available Layers","Sky","Sun","Moon","Clouds","Main Mountains","Waterfall","Landscape & Grass","Banyan Tree","River / Water","Birds","Stars","Shooting Star","Fog & Mist","Weather & Rain","Water Physics Preview","Flowers & Small Plants","Wildlife & Insects"] as const;
type LifeSeasonChoice=keyof typeof LIFE_SEASON_DATES;
function lifeLocalMidnight(timestamp:number) {
  const offset=LIFE_OBSERVER.utcOffsetHours*3600000;
  return Math.floor((timestamp+offset)/86400000)*86400000-offset;
}
function lifePreviewTime(now:number,mode:LifePreview,started:number,anchor:number,manualHour:number,selectedDate:string,season:LifeSeasonChoice) {
  const midnight=lifeLocalMidnight(anchor);
  const year=new Date(midnight+LIFE_OBSERVER.utcOffsetHours*3600000).getUTCFullYear();
  const duration=LIFE_SPEEDS[mode];
  if(duration){
    const progress=((now-started)%duration+duration)%duration/duration;
    if(mode.startsWith("year")){
      const offset=LIFE_OBSERVER.utcOffsetHours*3600000;
      const start=Date.UTC(year,0,1)-offset,end=Date.UTC(year+1,0,1)-offset;
      return start+(end-start)*progress;
    }
    return midnight+progress*(mode.startsWith("lunar")?LIFE_LUNAR_DAYS:1)*86400000;
  }
  if(mode==="auto")return now;
  if(mode==="date"||mode==="season"){
    const date=mode==="season"?year+"-"+LIFE_SEASON_DATES[season]:selectedDate;
    const parsed=Date.parse(date+"T00:00:00+05:30");
    return (Number.isFinite(parsed)?parsed:midnight)+manualHour*3600000;
  }
  if(mode==="dawn"||mode==="sunrise"||mode==="sunset"){
    const key=midnight+":"+mode;
    let hour=LIFE_HORIZON_PRESETS.get(key);
    if(hour===undefined){
      let best=Infinity;const morning=mode!=="sunset";hour=morning?7:17;
      const target=mode==="dawn"?-6:0;
      for(let minute=morning?180:720;minute<=(morning?720:1380);minute+=5){
        const error=Math.abs(lifeAstronomy(new Date(midnight+minute*60000)).sun.altitude-target);
        if(error<best){best=error;hour=minute/60;}
      }
      if(LIFE_HORIZON_PRESETS.size>=8)LIFE_HORIZON_PRESETS.clear();
      LIFE_HORIZON_PRESETS.set(key,hour);
    }
    return midnight+hour*3600000;
  }
  return midnight+(mode==="day"?12:mode==="morning"?9:mode==="afternoon"?15:mode==="evening"?17:mode==="night"?23:manualHour)*3600000;
}

type LifeGeometry = {height:number;terrainHeight:number};
const LIFE_GEOMETRY = new WeakMap<HTMLElement,LifeGeometry>();
const LIFE_HORIZON_PRESETS = new Map<string,number>();




type LifeWindOptions={custom:boolean;direction:number;speed:number;gust:number;frequency:number;turbulence:number};
const LIFE_WIND_OPTIONS:LifeWindOptions={custom:false,direction:90,speed:.5,gust:.35,frequency:.4,turbulence:.3};
type LifeWindTarget={options:LifeWindOptions;cloud:number;fog:number;rain:number};
type LifeWindMotion={elapsed:number;horizontal:number;strength:number;cloud:number[];fog:number;rain:number;rainTilt:number;direction:number;gust:number};
function lifeWindSample(options:LifeWindOptions,elapsed:number){
  const t=Math.max(0,elapsed)/1000;
  const frequency=.035+options.frequency*.15;
  const pulse=(.5+.5*Math.sin(t*frequency+1.7))**3;
  const turbulence=Math.sin(t*.81+1.1)*options.turbulence*.08;
  const gust=options.gust*pulse;
  const strength=lifeClamp(options.speed*(1+gust*.65+turbulence));
  const angle=(options.direction+options.turbulence*(18*Math.sin(t*.10)+7*Math.sin(t*.37)))*Math.PI/180;
  const direction=(angle*180/Math.PI%360+360)%360;
  return {strength,direction,horizontal:Math.sin(angle),vertical:-Math.cos(angle),gust:gust*options.speed};
}
function lifeWindAdvance(previous:LifeWindMotion,target:LifeWindTarget,elapsed:number){
  const dt=Math.max(0,Math.min(.12,(elapsed-previous.elapsed)/1000));
  const sample=lifeWindSample(target.options,elapsed);
  const ease=1-Math.exp(-dt*2.5);
  const horizontal=previous.horizontal+(sample.horizontal-previous.horizontal)*ease;
  const strength=previous.strength+(sample.strength-previous.strength)*ease;
  const altitude=[1.0,1.25,1.52];
  const cloud=previous.cloud.map((value,i)=>value+dt*horizontal*lifeClamp(strength*target.cloud*altitude[i]));
  return {elapsed,horizontal,strength,cloud,
    fog:previous.fog+dt*horizontal*lifeClamp(strength*target.fog*.75),
    rain:previous.rain+dt*horizontal*lifeClamp(strength*target.rain),
    rainTilt:horizontal*lifeClamp(strength*target.rain),
    direction:sample.direction,gust:sample.gust};
}
function lifeWindInitial(target:LifeWindTarget,elapsed:number){
  const sample=lifeWindSample(target.options,elapsed);
  return {elapsed,horizontal:sample.horizontal,strength:sample.strength,cloud:[0,0,0],fog:0,rain:0,rainTilt:sample.horizontal*lifeClamp(sample.strength*target.rain),direction:sample.direction,gust:sample.gust};
}
const LIFE_WIND_STATES=new WeakMap<HTMLElement,{target:LifeWindTarget;motion:LifeWindMotion}>();
function configureLifeWind(hero:HTMLElement,target:LifeWindTarget,elapsed:number){
  const state=LIFE_WIND_STATES.get(hero);
  if(state)state.target=target;
  else LIFE_WIND_STATES.set(hero,{target,motion:lifeWindInitial(target,elapsed)});
}
function renderLifeWind(hero:HTMLElement,elapsed:number){
  const state=LIFE_WIND_STATES.get(hero);
  if(!state)return;
  if(lifeReducedMotion(hero))state.motion=lifeWindInitial(state.target,0);
  else if(elapsed<state.motion.elapsed)state.motion=lifeWindInitial(state.target,elapsed);
  else state.motion=lifeWindAdvance(state.motion,state.target,elapsed);
  const m=state.motion;
  const strength=m.strength.toFixed(3);
  if(hero.style.getPropertyValue("--life-wind-strength")!==strength)hero.style.setProperty("--life-wind-strength",strength);
  const direction=m.horizontal.toFixed(3);
  if(hero.style.getPropertyValue("--life-wind-direction")!==direction)hero.style.setProperty("--life-wind-direction",direction);
  const label=hero.querySelector(".life-tester-wind");
  const text=`Wind ${Math.round(m.strength*100)}% · ${Math.round(m.direction)%360}° · Gust ${Math.round(m.gust*100)}%`;
  if(label&&label.textContent!==text)label.textContent=text;
}
function lifeAutoWind(season:ReturnType<typeof lifeSeason>,timestamp:number,storm:number):LifeWindOptions{
  const angles={winter:205,spring:115,summer:65,monsoon:90,"post-monsoon":145};
  const a=angles[season.skyFrom],b=angles[season.skyTo];
  const day=timestamp/86400000;
  return {custom:false,direction:a+(b-a)*season.skyBlend+18*Math.sin(day*.71),speed:lifeClamp(season.wind*(.86+.12*Math.sin(day*2.3))+storm*.17),
    gust:lifeClamp(.15+season.wind*.52+storm*.28),frequency:.22+season.wind*.54,turbulence:.16+season.wind*.46};
}

type LifeCloudOptions = {custom:boolean;coverage:number;wind:number;altitude:number;opacity:number;lighting:"auto"|"day"|"twilight"|"night"};
const LIFE_CLOUD_OPTIONS:LifeCloudOptions={custom:false,coverage:.45,wind:.5,altitude:0,opacity:1,lighting:"auto"};
type LifeCloudWeather=Pick<LifeCloudOptions,"coverage"|"wind"|"altitude"|"opacity">&{mist:number};

function createLifeClouds() {
  let seed=2371941;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  return Array.from({length:15},(_,i)=>{
    const band=Math.floor(i/5),slot=i%5;
    const radius=(band===0?94:band===1?105:135)*(0.7+random()*0.6);
    const depth=band===0?0.105:band===1?0.22:0.30;
    return {band,slot,radius,x:((slot+0.25+random()*0.5)*240+band*91)%1200,
      y:35+band*58+random()*26,threshold:0.035+slot*0.19+band*0.015,
      speed:(1.0+band*1.6)*(0.8+random()*0.4)*(band===1?-1:1),phase:random()*Math.PI*2,
      lobes:Array.from({length:8},(_,j)=>({
        x:radius*(-0.77+j*0.22+(random()-0.5)*0.15),y:-radius*depth*(0.35+random()*0.65),
        rx:radius*(0.25+random()*0.18),ry:radius*depth*(0.55+random()*0.65),
      }))};
  });
}
const LIFE_CLOUDS_V2=createLifeClouds();
type LifeCloud=typeof LIFE_CLOUDS_V2[number];

function lifeCloudPose(cloud:LifeCloud,elapsed:number,weather:LifeCloudWeather,width:number,height:number,reduced:boolean,motion?:LifeWindMotion) {
  const clamp=(v:number)=>Math.max(0,Math.min(1,v));
  const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
  const aspect=Math.max(0.85,Math.min(2.8,1200*height/(420*Math.max(1,width))));
  const padding=cloud.radius*1.55*aspect,period=1200+2*padding;
  const seconds=reduced?0:Math.max(0,elapsed)/1000;
  const drift=reduced?0:motion?motion.cloud[2-cloud.band]*Math.abs(cloud.speed):seconds*cloud.speed*weather.wind;
  const x=((cloud.x+padding+drift)%period+period)%period-padding;
  const y=cloud.y+weather.altitude*45+Math.sin(seconds/42+cloud.phase)*2.5;
  const stretch=1+Math.sin(seconds/36+cloud.phase)*0.055;
  const threshold=Math.max(0.025,cloud.threshold-(cloud.band===2?weather.mist*0.13:0));
  const density=smooth((weather.coverage-threshold)/0.16)*smooth(weather.coverage/0.12);
  const opacity=(width<620&&cloud.slot>=3?0:density*weather.opacity*(cloud.band===0?0.57:cloud.band===1?0.83:0.98));
  return {x,y,sx:aspect*stretch,sy:1+(1-stretch)*0.65,opacity};
}

type LifeCloudState={stage:HTMLElement;nodes:SVGGElement[];weather:LifeCloudWeather;width:number;height:number;reduced:boolean};
const LIFE_CLOUD_STATES=new WeakMap<HTMLElement,LifeCloudState>();
function configureLifeClouds(hero:HTMLElement,weather:LifeCloudWeather,lightX:number) {
  const stage=hero.querySelector<HTMLElement>(".life-cloud-stage");
  if(!stage){LIFE_CLOUD_STATES.delete(hero);return;}
  let state=LIFE_CLOUD_STATES.get(hero);
  if(!state||state.stage!==stage){
    state={stage,nodes:Array.from(stage.querySelectorAll<SVGGElement>("[data-life-cloud-v2]")),weather,width:0,height:0,reduced:false};
    LIFE_CLOUD_STATES.set(hero,state);
  }
  state.weather=weather;
  state.width=hero.clientWidth;
  state.height=hero.clientHeight;
  state.reduced=lifeReducedMotion(hero);
  const gradient=stage.querySelector("#life-cloud-v2-puff");
  const cx=(.25+.5*lifeClamp(lightX/100)).toFixed(3);
  if(gradient?.getAttribute("cx")!==cx)gradient?.setAttribute("cx",cx);
}
function renderLifeClouds(hero:HTMLElement,elapsed:number) {
  const state=LIFE_CLOUD_STATES.get(hero);
  if(!state)return;
  for(let i=0;i<state.nodes.length;i++){
    const node=state.nodes[i];
    const pose=lifeCloudPose(LIFE_CLOUDS_V2[i],elapsed,state.weather,state.width,state.height,state.reduced,LIFE_WIND_STATES.get(hero)?.motion);
    const opacity=pose.opacity.toFixed(3);
    if(node.getAttribute("opacity")!==opacity)node.setAttribute("opacity",opacity);
    if(pose.opacity<.001)continue;
    const transform=`translate(${pose.x.toFixed(2)} ${pose.y.toFixed(2)}) scale(${pose.sx.toFixed(3)} ${pose.sy.toFixed(3)})`;
    if(node.getAttribute("transform")!==transform)node.setAttribute("transform",transform);
  }
}
const LifeCloudField=memo(function LifeCloudField(){
  return (
    <div className="life-celestial-layer life-cloud-stage" aria-hidden="true">
      <svg width="100%" height="100%" viewBox="0 0 1200 420" preserveAspectRatio="none" focusable="false">
        <defs>
          <radialGradient id="life-cloud-v2-puff" cx=".4" cy=".27" r=".72">
            <stop stopColor="var(--life-cloud-v2-light,#f7f8fb)" stopOpacity=".98"/>
            <stop offset=".36" stopColor="var(--life-cloud-v2-light,#f7f8fb)" stopOpacity=".96"/>
            <stop offset=".70" stopColor="var(--life-cloud-v2-shadow,#aebdcc)" stopOpacity=".78"/>
            <stop offset="1" stopColor="var(--life-cloud-v2-shadow,#aebdcc)" stopOpacity="0"/>
          </radialGradient>
          <radialGradient id="life-cloud-v2-base" cx=".5" cy=".40" r=".65">
            <stop stopColor="var(--life-cloud-v2-shadow,#aebdcc)" stopOpacity=".93"/>
            <stop offset=".55" stopColor="var(--life-cloud-v2-shadow,#aebdcc)" stopOpacity=".60"/>
            <stop offset="1" stopColor="var(--life-cloud-v2-shadow,#aebdcc)" stopOpacity="0"/>
          </radialGradient>
        </defs>
        {LIFE_CLOUDS_V2.map((cloud,i)=>(
          <g key={i} data-life-cloud-v2={i} opacity="0">
            <ellipse cx="0" cy="4" rx={cloud.radius} ry={cloud.radius*(cloud.band===0?.085:.16)} fill="url(#life-cloud-v2-base)"/>
            {cloud.lobes.map((lobe,j)=><ellipse key={j} cx={lobe.x} cy={lobe.y} rx={lobe.rx} ry={lobe.ry} fill="url(#life-cloud-v2-puff)"/>)}
            <ellipse cx={cloud.radius*.12} cy={cloud.radius*.04} rx={cloud.radius*.83} ry={cloud.radius*(cloud.band===0?.07:.12)} fill="url(#life-cloud-v2-base)" opacity=".55"/>
          </g>
        ))}
      </svg>
    </div>
  );
});


type LifeFogOptions={custom:boolean;density:number;altitude:number;wind:number;visibility:number;opacity:number};
const LIFE_FOG_OPTIONS:LifeFogOptions={custom:false,density:.5,altitude:0,wind:.45,visibility:.6,opacity:1};
type LifeFogWeather=Omit<LifeFogOptions,"custom">;
function lifeFogDensity(mist:number,cloud:number,altitude:number,hourAngle:number){
  const morning=1-lifeSmooth((hourAngle+20)/40);
  const daylight=lifeSmooth((altitude+2)/36);
  const damp=lifeSmooth((mist-.25)/.60);
  const dawn=lifeSmooth((altitude+16)/14)*(1-lifeSmooth((altitude-3)/25))*morning;
  const rain=lifeSmooth((cloud-.48)/.46);
  return lifeClamp(mist*(.20+.38*(1-daylight)+.46*dawn)+rain*.28+damp*.05);
}
function lifeFogVisibility(density:number,opacity:number){return 1-lifeClamp(density*opacity*.76);}
const LIFE_FOG_BANDS=[
  {
    "depth": "rear",
    "x": 260,
    "y": 191,
    "rx": 440,
    "ry": 39,
    "strength": 0.62,
    "speed": 0.77,
    "phase": 0.3
  },
  {
    "depth": "rear",
    "x": 940,
    "y": 215,
    "rx": 480,
    "ry": 45,
    "strength": 0.57,
    "speed": -0.62,
    "phase": 2.1
  },
  {
    "depth": "front",
    "x": 180,
    "y": 267,
    "rx": 320,
    "ry": 23,
    "strength": 0.47,
    "speed": 0.83,
    "phase": 1.3
  },
  {
    "depth": "front",
    "x": 555,
    "y": 280,
    "rx": 350,
    "ry": 26,
    "strength": 0.63,
    "speed": -0.71,
    "phase": 3.2
  },
  {
    "depth": "front",
    "x": 1000,
    "y": 262,
    "rx": 345,
    "ry": 21,
    "strength": 0.49,
    "speed": 1.09,
    "phase": 5.1
  },
  {
    "depth": "front",
    "x": 350,
    "y": 310,
    "rx": 390,
    "ry": 25,
    "strength": 0.37,
    "speed": -0.92,
    "phase": 4.2
  },
  {
    "depth": "front",
    "x": 890,
    "y": 321,
    "rx": 390,
    "ry": 27,
    "strength": 0.32,
    "speed": 0.65,
    "phase": 2.7
  }
] as const;
type LifeFogBand=typeof LIFE_FOG_BANDS[number];
function lifeFogPose(band:LifeFogBand,elapsed:number,weather:LifeFogWeather,width:number,reduced:boolean,motion?:LifeWindMotion){
  const seconds=reduced?0:Math.max(0,elapsed)/1000;
  const phase=(reduced?0:motion?motion.fog*Math.abs(band.speed):seconds*weather.wind*band.speed)/28+band.phase;
  const mobile=width<620;
  const displacement=reduced||!motion?0:motion.fog*Math.abs(band.speed)*1.7;
  const x=band.x+Math.sin(phase)*65+Math.sin(displacement/125)*125;
  const y=band.y+(mobile?25:0)+weather.altitude*48+Math.sin(phase*.63)*4;
  const scale=1+Math.sin(phase*.43)*.08;
  const strength=band.strength*weather.density*weather.opacity;
  const opacity=lifeClamp(strength*(.5+.5*(1-weather.visibility))*(.85+.15*Math.cos(phase*.5)));
  return {x,y,scale,opacity};
}
type LifeFogState={nodes:{node:SVGGElement;band:LifeFogBand}[];weather:LifeFogWeather;width:number;reduced:boolean};
const LIFE_FOG_STATES=new WeakMap<HTMLElement,LifeFogState>();
function configureLifeFog(hero:HTMLElement,weather:LifeFogWeather){
  const nodes=Array.from(hero.querySelectorAll<SVGGElement>("[data-life-fog-band]"));
  if(!nodes.length){LIFE_FOG_STATES.delete(hero);return;}
  const state=LIFE_FOG_STATES.get(hero);
  if(state&&state.nodes.length===nodes.length&&state.nodes.every((item,i)=>item.node===nodes[i])){
    state.weather=weather;state.width=hero.clientWidth;
    state.reduced=lifeReducedMotion(hero);
    return;
  }
  LIFE_FOG_STATES.set(hero,{nodes:nodes.map(node=>({node,band:LIFE_FOG_BANDS[Number(node.dataset.lifeFogBand)]})),weather,width:hero.clientWidth,reduced:lifeReducedMotion(hero)});
}
function renderLifeFog(hero:HTMLElement,elapsed:number){
  const state=LIFE_FOG_STATES.get(hero);
  if(!state)return;
  for(const {node,band} of state.nodes){
    const pose=lifeFogPose(band,elapsed,state.weather,state.width,state.reduced,LIFE_WIND_STATES.get(hero)?.motion);
    const opacity=pose.opacity.toFixed(3);
    if(node.getAttribute("opacity")!==opacity)node.setAttribute("opacity",opacity);
    if(pose.opacity<.001)continue;
    const transform=`translate(${pose.x.toFixed(2)} ${pose.y.toFixed(2)}) scale(${pose.scale.toFixed(3)} 1)`;
    if(node.getAttribute("transform")!==transform)node.setAttribute("transform",transform);
  }
}
const LifeFogField=memo(function LifeFogField({depth}:{depth:LifeFogBand["depth"]}){
  const gradientId="life-fog-v2-"+depth;
  return (
    <div className="life-celestial-layer" style={{zIndex:depth==="rear"?LIFE_SCENE_DEPTH.celestial:LIFE_SCENE_DEPTH.atmosphere}} aria-hidden="true">
      <svg width="100%" height="100%" viewBox="0 0 1200 420" preserveAspectRatio="none" focusable="false">
        <defs>
          <radialGradient id={gradientId} cx=".5" cy=".5" r=".5">
            <stop stopColor="var(--life-fog-v2-color,#c8d6df)" stopOpacity=".96"/>
            <stop offset=".32" stopColor="var(--life-fog-v2-color,#c8d6df)" stopOpacity=".72"/>
            <stop offset=".65" stopColor="var(--life-fog-v2-color,#c8d6df)" stopOpacity=".33"/>
            <stop offset="1" stopColor="var(--life-fog-v2-color,#c8d6df)" stopOpacity="0"/>
          </radialGradient>
        </defs>
        {LIFE_FOG_BANDS.map((band,i)=>band.depth===depth&&(
          <g key={i} data-life-fog-band={i} opacity="0" fill={`url(#${gradientId})`}>
            <ellipse rx={band.rx} ry={band.ry}/>
            <ellipse cx={-band.rx*.31} cy={-band.ry*.26} rx={band.rx*.63} ry={band.ry*.68} opacity=".55"/>
            <ellipse cx={band.rx*.34} cy={band.ry*.15} rx={band.rx*.59} ry={band.ry*.65} opacity=".49"/>
          </g>
        ))}
      </svg>
    </div>
  );
});


type LifeWeatherOptions={custom:boolean;type:"clear"|"cloudy"|"rain"|"thunderstorm";intensity:number;wind:number;lightning:number;visibility:number};
const LIFE_WEATHER_OPTIONS:LifeWeatherOptions={custom:false,type:"rain",intensity:.55,wind:.5,lightning:.4,visibility:.65};
function lifeRainHash(index:number,salt:number){
  let x=Math.imul(index^salt,0x45d9f3b);
  x=Math.imul(x^(x>>>16),0x45d9f3b);
  return ((x^(x>>>16))>>>0)/4294967295;
}
function lifeAutoWeather(timestamp:number,cloud:number,moisture:number,wind:number){
  const hour=timestamp/3600000;
  const wetness=lifeClamp(.12+.88*cloud*.85+.15*moisture);
  const variation=.5+.26*Math.sin(hour*.19)+.16*Math.sin(hour*.071+2)+.08*Math.sin(hour*.47);
  const rain=lifeSmooth((variation-(.91-.73*wetness))/.32)*lifeSmooth((wetness-.12)/.48)*(.25+.75*wetness);
  const storm=lifeSmooth((rain-.52)/.37)*lifeSmooth((wind-.30)/.55);
  return {rain,storm,wind:lifeClamp(wind*(.65+.65*rain)),visibility:lifeClamp(1-.62*rain-.16*storm),cloud:lifeClamp(Math.max(cloud,rain*.95+storm*.18))};
}
function lifeCustomWeather(options:LifeWeatherOptions){
  const wet=options.type==="rain"||options.type==="thunderstorm";
  const rain=wet?lifeClamp(options.intensity):0;
  const storm=options.type==="thunderstorm"?lifeClamp(options.lightning):0;
  return {rain,storm,wind:lifeClamp(options.wind),visibility:lifeClamp(options.visibility),cloud:options.type==="clear"?.08:options.type==="cloudy"?.68:options.type==="rain"?Math.max(.68,rain):.98};
}
type LifeWeather=ReturnType<typeof lifeAutoWeather>;
function lifeRainDrop(index:number,band:number,width:number,height:number,elapsed:number,wind:number,reduced:boolean,motion?:LifeWindMotion){
  const random=(salt:number)=>lifeRainHash(index+band*1000,salt);
  const seconds=reduced?0:Math.max(0,elapsed)/1000;
  const speed=[140,310,540][band]*(.72+.56*random(19));
  const length=[8,17,32][band]*(.65+.7*random(23));
  const dx=(motion?motion.rainTilt:wind)*[.14,.23,.32][band]*length;
  const period=height+length*2;
  const travel=seconds*speed;
  const y=((random(31)*period+travel)%period+period)%period-length;
  const horizontalPeriod=width+120;
  const x=((random(41)*horizontalPeriod+(motion?(reduced?0:motion.rain)*speed:travel*wind)*[.14,.23,.32][band])%horizontalPeriod+horizontalPeriod)%horizontalPeriod-60;
  return {x,y,dx,length};
}
function lifeLightning(elapsed:number,storm:number,reduced:boolean){
  if(reduced||storm<=0)return 0;
  const slot=Math.floor(Math.max(0,elapsed)/18000);
  if(lifeRainHash(slot,71)>storm*.82)return 0;
  const start=2000+lifeRainHash(slot,91)*10000;
  const age=elapsed-slot*18000-start;
  if(age<0||age>780)return 0;
  return lifeSmooth(age/150)*(1-lifeSmooth((age-150)/630))*.13*storm;
}
type LifeRainState={canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D;width:number;height:number;weather:LifeWeather;light:number;reduced:boolean;drawn:boolean};
const LIFE_RAIN_STATES=new WeakMap<HTMLElement,LifeRainState>();
function configureLifeRain(hero:HTMLElement,weather:LifeWeather,light:number){
  const canvas=hero.querySelector<HTMLCanvasElement>("[data-life-rain]");
  if(!canvas){LIFE_RAIN_STATES.delete(hero);return;}
  let state=LIFE_RAIN_STATES.get(hero);
  if(!state||state.canvas!==canvas){
    const ctx=canvas.getContext("2d");
    if(!ctx)return;
    state={canvas,ctx,width:0,height:0,weather,light,reduced:false,drawn:false};
    LIFE_RAIN_STATES.set(hero,state);
  }
  state.weather=weather;state.light=light;
  state.reduced=lifeReducedMotion(hero);
  const width=Math.max(1,hero.clientWidth),height=Math.max(1,hero.clientHeight);
  const dpr=lifeCanvasDpr(hero);
  const pixelWidth=Math.round(width*dpr),pixelHeight=Math.round(height*dpr);
  if(canvas.width!==pixelWidth||canvas.height!==pixelHeight||state.width!==width||state.height!==height){
    canvas.width=pixelWidth;canvas.height=pixelHeight;
    state.width=width;state.height=height;
    state.ctx.setTransform(pixelWidth/width,0,0,pixelHeight/height,0,0);
    state.drawn=false;
  }
}
function renderLifeRain(hero:HTMLElement,elapsed:number){
  const state=LIFE_RAIN_STATES.get(hero);
  if(!state)return;
  const {ctx,width,height,weather,light,reduced}=state;
  const flash=lifeLightning(elapsed,weather.storm,reduced);
  if(weather.rain<.003&&flash<.001){
    if(state.drawn){ctx.clearRect(0,0,width,height);state.drawn=false;}
    return;
  }
  ctx.clearRect(0,0,width,height);
  if(flash>.001){
    const glow=ctx.createRadialGradient(width*.62,height*.10,0,width*.62,height*.10,Math.max(width,height)*.85);
    glow.addColorStop(0,`rgba(218,232,255,${flash.toFixed(3)})`);
    glow.addColorStop(1,"rgba(218,232,255,0)");
    ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
  }
  const scale=Math.min(1,Math.max(.24,width*height/420000))*(reduced?.38:1)*LIFE_QUALITY[lifeRenderProfile(hero).quality].detail;
  const base=[92,76,48];
  for(let band=0;band<3;band++){
    const count=Math.ceil(base[band]*scale*weather.rain);
    if(!count)continue;
    ctx.beginPath();
    ctx.lineWidth=[.55,.85,1.25][band];
    ctx.strokeStyle=`rgba(202,224,243,${([.20,.30,.39][band]*(.48+.52*light)*(.38+.62*weather.rain)).toFixed(3)})`;
    for(let i=0;i<count;i++){
      const drop=lifeRainDrop(i,band,width,height,elapsed,weather.wind,reduced,LIFE_WIND_STATES.get(hero)?.motion);
      ctx.moveTo(drop.x,drop.y);
      ctx.lineTo(drop.x+drop.dx,drop.y+drop.length);
    }
    ctx.stroke();
  }
  state.drawn=true;
}
const LifeRainField=memo(function LifeRainField(){
  return <div className="life-celestial-layer" style={{zIndex:LIFE_SCENE_DEPTH.atmosphere}} aria-hidden="true">
    <canvas data-life-rain style={{display:"block",width:"100%",height:"100%"}}/>
  </div>;
});


type LifeBirdOptions={custom:boolean;count:number;speed:number;altitude:number;formation:"auto"|"single"|"v"|"loose";frequency:number};
const LIFE_BIRD_OPTIONS:LifeBirdOptions={custom:false,count:12,speed:.5,altitude:0,formation:"auto",frequency:.8};
function lifeBirdActivity(altitude:number,rain:number,storm:number,seasonFactor:number,wind:number){
  const daylight=lifeSmooth((altitude+3)/11);
  const feeding=1-lifeSmooth((altitude-10)/50);
  return lifeClamp(daylight*(.55+.45*feeding)*seasonFactor*(1-lifeSmooth(rain/.8))*(1-lifeSmooth(storm/.7))*(1-.55*lifeSmooth((wind-.65)/.35)));
}
function lifeBirdFormation(index:number,formation:string){
  if(formation==="single")return {x:0,y:0};
  if(formation==="v"){
    const rank=Math.ceil(index/2);
    return {x:-rank*23,y:(index%2?1:-1)*rank*11};
  }
  return {x:-index*20,y:(lifeRainHash(index,131)-.5)*25};
}
function lifeBirdFlight(group:number,clock:number,activity:number,frequency:number,formation:LifeBirdOptions["formation"],altitude:number,count:number){
  const slotLength=65;
  const local=clock+group*21+17;
  const slot=Math.floor(local/slotLength);
  const seed=slot*19+group*97;
  const random=(salt:number)=>lifeRainHash(seed,salt);
  const chance=lifeClamp(frequency*(.45+.55*activity));
  const duration=26+random(71)*13;
  const t=(local-slot*slotLength-5)/duration;
  if(activity<.002||frequency<=0||count<=0||t<0||t>1||random(19)>chance)return null;
  const direction=random(31)>.5?1:-1;
  const depth=(slot+group)%3;
  const scale=[.55,.83,1.16][depth];
  const pattern=formation==="auto"?(random(41)<.27?"single":random(41)<.66?"v":"loose"):formation;
  const size=pattern==="single"?1:Math.min(count,3+Math.floor(random(59)*4));
  const x=direction>0?-190+1580*t:1390-1580*t;
  const y=65+depth*38+random(53)*31+altitude*55+Math.sin(t*Math.PI*2+random(83)*3)*16+Math.sin(t*Math.PI)*10;
  return {x,y,direction,depth,scale,pattern,size,opacity:activity*lifeSmooth(t/.09)*lifeSmooth((1-t)/.12),seed,t};
}
function lifeBirdWing(clock:number,seed:number,index:number){
  const phase=clock*(1.65+lifeRainHash(seed+index,111)*.8)+index*.71;
  const glide=lifeSmooth((Math.sin(clock*.26+lifeRainHash(seed+index,151)*6.28)+.18)/.6);
  const flap=Math.sin(phase*2*Math.PI);
  return {lift:.16+(1-glide)*flap*.82,glide};
}
type LifeBirdNode={body:SVGGElement;wings:SVGPathElement[]};
type LifeBirdState={stage:HTMLElement;nodes:LifeBirdNode[];options:LifeBirdOptions;activity:number;width:number;height:number;reduced:boolean;elapsed:number;clocks:number[]};
const LIFE_BIRD_STATES=new WeakMap<HTMLElement,LifeBirdState>();
function configureLifeBirds(hero:HTMLElement,options:LifeBirdOptions,activity:number,elapsed:number){
  const stage=hero.querySelector<HTMLElement>("[data-life-bird-stage]");
  if(!stage){LIFE_BIRD_STATES.delete(hero);return;}
  let state=LIFE_BIRD_STATES.get(hero);
  if(!state||state.stage!==stage){
    state={stage,nodes:Array.from(stage.querySelectorAll<SVGGElement>("[data-life-bird-v2]")).map(body=>({body,wings:Array.from(body.querySelectorAll<SVGPathElement>("[data-life-bird-wing]"))})),options,activity,width:0,height:0,reduced:false,elapsed,clocks:[0,0,0]};
    LIFE_BIRD_STATES.set(hero,state);
  }
  state.options=options;state.activity=activity;state.width=hero.clientWidth;state.height=hero.clientHeight;
  state.reduced=lifeReducedMotion(hero);
}
function renderLifeBirds(hero:HTMLElement,elapsed:number){
  const state=LIFE_BIRD_STATES.get(hero);
  if(!state)return;
  const {nodes,options,activity,width,height,reduced}=state;
  if(elapsed<state.elapsed)state.clocks=[0,0,0];
  const dt=reduced?0:Math.max(0,Math.min(.12,(elapsed-state.elapsed)/1000));
  state.elapsed=elapsed;
  const wind=LIFE_WIND_STATES.get(hero)?.motion;
  const windPush=(wind?.horizontal??0)*(wind?.strength??0);
  const maxCount=Math.min(lifeDetailCount(hero,width<620?9:18),options.count);
  const aspect=Math.max(.8,Math.min(2.6,1200*height/(420*Math.max(1,width))));
  const set=(node:SVGElement,key:string,value:string)=>{if(node.getAttribute(key)!==value)node.setAttribute(key,value);};
  for(let group=0;group<3;group++){
    const limit=Math.max(0,Math.min(6,Math.ceil((maxCount-group)/3)));
    const current=lifeBirdFlight(group,state.clocks[group],activity,options.frequency,options.formation,options.altitude,limit);
    const assist=(current?.direction??1)*windPush;
    state.clocks[group]+=dt*(.45+options.speed*1.1)*(1+.22*assist);
    const flight=reduced?null:lifeBirdFlight(group,state.clocks[group],activity,options.frequency,options.formation,options.altitude,limit);
    for(let j=0;j<6;j++){
      const {body,wings}=nodes[group*6+j];
      if(!flight||j>=flight.size){set(body,"opacity","0");continue;}
      const offset=lifeBirdFormation(j,flight.pattern);
      const birdScale=flight.scale*(.86+.22*lifeRainHash(flight.seed+j,191));
      const wobble=Math.sin(state.clocks[group]*.9+j*1.8)*2.5;
      const x=flight.x+offset.x*flight.direction*aspect;
      const y=flight.y+offset.y+wobble;
      const wing=lifeBirdWing(state.clocks[group],flight.seed,j);
      const bank=Math.sin(flight.t*Math.PI*2+j*.4)*5+windPush*4;
      set(body,"opacity",(flight.opacity*(.68+.25*flight.depth/2)).toFixed(3));
      set(body,"transform",`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(birdScale*flight.direction*aspect).toFixed(3)} ${birdScale.toFixed(3)}) rotate(${bank.toFixed(2)})`);
      const lift=wing.lift*10;
      set(wings[0],"d",`M-2 0 Q-6 ${(-3-lift*.6).toFixed(2)} -14 ${(-2-lift).toFixed(2)} Q-10 ${(2-lift*.2).toFixed(2)} -3 2Z`);
      set(wings[1],"d",`M0 1 Q-4 ${(-1-lift*.5).toFixed(2)} -11 ${(4-lift*.8).toFixed(2)} Q-7 4 -2 2Z`);
    }
  }
}
const LifeBirdField=memo(function LifeBirdField(){
  return <div className="life-celestial-layer" data-life-bird-stage aria-hidden="true">
    <svg width="100%" height="100%" viewBox="0 0 1200 420" preserveAspectRatio="none" focusable="false" fill="var(--life-bird-color,#344657)">
      {Array.from({length:18},(_,i)=><g key={i} data-life-bird-v2 opacity="0">
        <path data-life-bird-wing d="M-2 0 Q-6 -5 -14 -4 Q-10 1 -3 2Z"/>
        <path d="M-7 2 Q-3 -2 3 -1 Q5 -3 7 0 L4 2 Q1 3 -3 2 L-8 4Z"/>
        <path data-life-bird-wing d="M0 1 Q-4 -1 -11 4 Q-7 4 -2 2Z"/>
      </g>)}
    </svg>
  </div>;
});


type LifeLightingOptions={custom:boolean;ambient:number;sun:number;moon:number;shadow:number;temperature:number;scattering:number};
const LIFE_LIGHTING_OPTIONS:LifeLightingOptions={custom:false,ambient:.5,sun:.5,moon:.5,shadow:.5,temperature:.5,scattering:.5};
function lifeLightingValues(altitude:number,moonlight:number,daylight:number,twilight:number,cloud:number,weather:number,seasonWarmth:number,sunX:number,moonX:number,drift:number,options:LifeLightingOptions){
  const ambientScale=options.custom?options.ambient*2:1;
  const sunScale=options.custom?options.sun*2:1;
  const moonScale=options.custom?options.moon*2:1;
  const shadowScale=options.custom?options.shadow*2:1;
  const scattering=options.custom?options.scattering*2:1;
  const temperature=options.custom?(options.temperature-.5)*2:seasonWarmth;
  const cloudShadow=lifeSmooth((cloud-.15)/.78)*(.65+.35*Math.sin(drift*.032+1.2));
  const sun=lifeClamp(lifeSmooth((altitude+2)/22)*(1-.70*cloudShadow)*(1-.76*weather)*sunScale);
  const moon=lifeClamp(moonlight*(1-.68*cloud)*(1-.76*weather)*moonScale);
  const ambient=lifeClamp(daylight*(.80+.20*sun)*(1-.42*weather)*ambientScale);
  const exposure=lifeClamp((.14+.76*ambient+.10*sun+.18*moon)*(.55+.45*ambientScale));
  const warm=lifeClamp(twilight*(.85+.15*seasonWarmth)*scattering*(1-.58*weather)*sunScale);
  const shadow=lifeClamp((sun*.75+moon*.35)*shadowScale);
  const direction=(sunX*sun+moonX*moon+50*.001)/(sun+moon+.001);
  return {sun,moon,ambient,exposure,warm,shadow,direction,temperature,scattering,cloudShadow,ambientScale,sunScale,moonScale};
}
function lifeLightColor(color:LifeRGB,temperature:number,exposure:number):LifeRGB{
  const warmth=temperature*.09;
  return [color[0]*exposure*(1+warmth),color[1]*exposure*(1+warmth*.18),color[2]*exposure*(1-warmth)];
}


type LifeWaterOptions={custom:boolean;level:number;flow:number;waves:number;turbulence:number;reflection:number;transparency:number;spray:number};
const LIFE_WATER_OPTIONS:LifeWaterOptions={custom:false,level:.5,flow:.5,waves:.5,turbulence:.5,reflection:.5,transparency:.5,spray:.5};
function lifeWaterValues(level:number,flow:number,wind:number,rain:number,light:number,solar:number,lunar:number,options:LifeWaterOptions){
 const depth=lifeClamp(options.custom?options.level:level);
 const speed=lifeClamp(options.custom?options.flow:flow*(.8+.2*rain));
 const waves=lifeClamp(options.custom?options.waves:.08+.48*wind+.25*rain);
 const turbulence=lifeClamp(options.custom?options.turbulence:.10+.42*speed+.26*rain);
 const reflection=lifeClamp(options.custom?options.reflection:.68-.26*turbulence-.16*rain);
 const transparency=lifeClamp(options.custom?options.transparency:.76-.38*rain-.24*turbulence);
 const spray=lifeClamp(options.custom?options.spray:.12+.72*speed);
 return {depth,speed,waves,turbulence,reflection,transparency,spray,rain:lifeClamp(rain),ambient:lifeClamp(light),solar:lifeClamp(solar*reflection),lunar:lifeClamp(lunar*reflection)};
}
type LifeWaterValues=ReturnType<typeof lifeWaterValues>;
function lifeWaterFall(age:number,height:number,flow:number){
 const g=9.81;
 const initial=.45+2.2*lifeClamp(flow);
 const t=Math.max(0,age);
 return Math.min(Math.max(0,height),initial*t+.5*g*t*t);
}
function lifeWaterFallDuration(height:number,flow:number){
 const initial=.45+2.2*lifeClamp(flow);
 return (Math.sqrt(initial*initial+2*9.81*Math.max(0,height))-initial)/9.81;
}
function lifeWaterWave(x:number,t:number,waves:number,turbulence:number){
 return waves*(Math.sin(x*.027-t*2.1)*1.8+Math.sin(x*.069+t*1.25)*.65)+turbulence*.48*Math.sin(x*.16-t*3.2);
}
function lifeWaterRipple(age:number,strength:number){
 const t=Math.max(0,age);
 return {radius:4+t*(12+16*strength),opacity:lifeClamp((1-t/1.8)*strength)};
}
function lifeWaterSpray(age:number,velocity:number,angle:number,wind:number){
 const t=Math.max(0,age);
 return {x:(Math.cos(angle)*velocity+wind*.65)*t,y:Math.sin(angle)*velocity*t-.5*9.81*t*t};
}
type LifeWaterPalette={deep:string;shallow:string;sky:string;land:string;glint:string;reflection:string;sunX:number;moonX:number};
type LifeWaterState={canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D;width:number;height:number;values:LifeWaterValues;palette:LifeWaterPalette;reduced:boolean};
const LIFE_WATER_STATES=new WeakMap<HTMLElement,LifeWaterState>();
function configureLifeWater(hero:HTMLElement,values:LifeWaterValues,palette:LifeWaterPalette){
 const canvas=hero.querySelector<HTMLCanvasElement>("[data-life-water-preview]");
 if(!canvas){LIFE_WATER_STATES.delete(hero);return;}
 let state=LIFE_WATER_STATES.get(hero);
 if(!state||state.canvas!==canvas){
   const ctx=canvas.getContext("2d");if(!ctx)return;
   state={canvas,ctx,width:0,height:0,values,palette,reduced:false};LIFE_WATER_STATES.set(hero,state);
 }
 state.values=values;state.palette=palette;
 state.reduced=lifeReducedMotion(hero);
 const width=Math.max(1,hero.clientWidth),height=Math.max(1,hero.clientHeight),dpr=lifeCanvasDpr(hero);
 const pw=Math.round(width*dpr),ph=Math.round(height*dpr);
 if(canvas.width!==pw||canvas.height!==ph||state.width!==width||state.height!==height){
   canvas.width=pw;canvas.height=ph;state.width=width;state.height=height;state.ctx.setTransform(pw/width,0,0,ph/height,0,0);
 }
}
function renderLifeWater(hero:HTMLElement,elapsed:number){
 const state=LIFE_WATER_STATES.get(hero);if(!state)return;
 const {ctx,width:w,height:h,values:v,palette:p,reduced}=state;
 const t=reduced?0:Math.max(0,elapsed)/1000;
 const wind=LIFE_WIND_STATES.get(hero)?.motion;
 const push=(wind?.horizontal??0)*(wind?.strength??0);
 const top=h*(.88-.29*v.depth),depth=h-top;
 const unit=Math.min(w/1200,h/420);
 ctx.clearRect(0,0,w,h);
 if(v.depth<.001)return;
 ctx.save();
 ctx.beginPath();ctx.moveTo(0,h);
 for(let x=0;x<=w+12;x+=12)ctx.lineTo(x,top+lifeWaterWave(x,t,v.waves,v.turbulence)*unit);
 ctx.lineTo(w,h);ctx.closePath();ctx.clip();
 const fill=ctx.createLinearGradient(0,top,0,h);fill.addColorStop(0,p.shallow);fill.addColorStop(1,p.deep);
 ctx.fillStyle=fill;ctx.fillRect(0,top-8,w,depth+8);
 // Stylized bottom and environmental reflection, not a rendered terrain mirror.
 ctx.fillStyle=p.land;ctx.globalAlpha=v.transparency*.22;
 for(let i=0;i<18;i++){const x=lifeRainHash(i,21)*w,y=top+lifeRainHash(i,33)*depth;ctx.beginPath();ctx.ellipse(x,y,3+lifeRainHash(i,51)*13,1.5+lifeRainHash(i,61)*4,0,0,Math.PI*2);ctx.fill();}
 ctx.globalAlpha=v.reflection*.32;ctx.fillStyle=p.sky;ctx.fillRect(0,top,w,depth*.38);ctx.globalAlpha=1;
 for(const [x,amount] of [[p.sunX,v.solar],[p.moonX,v.lunar]]){
   if(amount<.001)continue;
   const cx=x*w/100,r=Math.max(8,w*.12);
   const reflection=ctx.createRadialGradient(cx,top+depth*.24,0,cx,top+depth*.24,r);
   reflection.addColorStop(0,p.reflection);reflection.addColorStop(1,"transparent");
   ctx.fillStyle=reflection;ctx.globalAlpha=amount;ctx.fillRect(cx-r,top,r*2,depth);ctx.globalAlpha=1;
 }
 ctx.strokeStyle=p.glint;ctx.lineWidth=Math.max(.5,unit);
 const count=lifeDetailCount(hero,w<620?28:58);
 for(let i=0;i<count;i++){
   const y=top+lifeRainHash(i,93)*depth;
   const span=8+lifeRainHash(i,95)*w*.09;
   const x=((lifeRainHash(i,99)*w+t*(9+v.speed*36+push*12))%w+w)%w;
   ctx.globalAlpha=(.09+.23*v.waves)*(.35+.65*v.ambient);
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+span*.5,y+lifeWaterWave(x,t,v.waves,v.turbulence)*unit,x+span,y);ctx.stroke();
 }
 for(let i=0;i<Math.ceil(v.rain*(w<620?12:30));i++){
   const age=(t+lifeRainHash(i,121)*1.8)%1.8;
   const ripple=lifeWaterRipple(age,v.rain);
   ctx.globalAlpha=ripple.opacity*.35;ctx.beginPath();ctx.ellipse(lifeRainHash(i,123)*w,top+lifeRainHash(i,125)*depth,ripple.radius*unit,ripple.radius*.25*unit,0,0,Math.PI*2);ctx.stroke();
 }
 ctx.restore();
 // Small isolated gravity/spray test above the sample basin.
 if(v.speed>.001){
   const fallHeight=h*.19,metres=8,period=lifeWaterFallDuration(metres,v.speed);
   const cx=w*.27,baseY=top+depth*.15;
   ctx.strokeStyle=p.glint;ctx.lineWidth=Math.max(.7,unit*1.3);
   for(let i=0;i<(w<620?12:24);i++){
     const age=(t+lifeRainHash(i,141)*period)%period;
     const y=baseY-fallHeight+lifeWaterFall(age,metres,v.speed)/metres*fallHeight;
     const x=cx+(lifeRainHash(i,145)-.5)*w*.035*v.speed;
     ctx.globalAlpha=.24+.38*v.speed;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+Math.max(2,fallHeight*.045));ctx.stroke();
   }
   ctx.fillStyle=p.glint;
   for(let i=0;i<Math.ceil(v.spray*(w<620?12:24));i++){
     const age=(t+lifeRainHash(i,151)*1.1)%1.1;
     const velocity=2+lifeRainHash(i,153)*3;
     const particle=lifeWaterSpray(age,velocity,.5+lifeRainHash(i,155)*2.15,push);
     if(particle.y<0)continue;
     ctx.globalAlpha=(1-age/1.1)*v.spray*.55;ctx.beginPath();ctx.arc(cx+particle.x*fallHeight/metres,baseY-particle.y*fallHeight/metres,Math.max(.6,unit),0,Math.PI*2);ctx.fill();
   }
 }
 ctx.globalAlpha=1;
}
const LifeWaterPreview=memo(function LifeWaterPreview(){
 return <div className="life-celestial-layer" style={{zIndex:LIFE_SCENE_DEPTH.water}} aria-hidden="true"><canvas data-life-water-preview style={{display:"block",width:"100%",height:"100%"}}/></div>;
});


type LifeWaterfallOptions={custom:boolean;intensity:number;width:number;speed:number;transparency:number;foam:number;spray:number;mist:number};
const LIFE_WATERFALL_OPTIONS:LifeWaterfallOptions={custom:false,intensity:.5,width:.5,speed:.5,transparency:.5,foam:.5,spray:.5,mist:.5};
function lifeWaterfallValues(water:LifeWaterValues,options:LifeWaterfallOptions){
 const intensity=lifeClamp(options.custom?options.intensity:water.speed);
 return {intensity,width:lifeClamp(options.custom?options.width:.18+.82*intensity),speed:lifeClamp(options.custom?options.speed:water.speed),transparency:lifeClamp(options.custom?options.transparency:water.transparency),foam:lifeClamp(options.custom?options.foam:.28+.62*water.turbulence)*intensity,spray:lifeClamp(options.custom?options.spray:water.spray)*intensity,mist:lifeClamp(options.custom?options.mist:.24+.55*water.spray)*intensity,ambient:water.ambient};
}

const LIFE_CLIFF_CHANNELS=[[0.31,0.31,0.35,0.88,0.083],[0.3,0.31,0.345,0.88,0.079],[0.31,0.34,0.335,0.88,0.031],[0.28,0.28,0.335,0.88,0.147],[0.31,0.33,0.35,0.88,0.086]] as const; // winter, spring, summer, monsoon, post-monsoon; source x/y, impact x/y, channel width
function lifeCliffGeometry(w:number,h:number,level:number,weights:readonly number[]){
 const [sx,sy,ix,iy,channel]=LIFE_CLIFF_CHANNELS[0].map((_,j)=>LIFE_CLIFF_CHANNELS.reduce((sum,anchor,i)=>sum+anchor[j]*weights[i],0));
 const responsive=lifeSmooth((w-520)/240);
 const width=w*(1.04-.26*responsive);
 const impactX=width*ix,x=width*sx;
 const bottom=lifeRiverEdge(impactX,w,h,level)+h*.012;
 const desiredTop=h*(.48-.07*responsive);
 const height=Math.max(h*.15,(bottom-desiredTop)/(iy-sy));
 const top=bottom-height*(iy-sy);
 const y=top-height*sy;
 return {x,top,impactX,bottom,width,height,y,channelWidth:width*channel};
}
type LifeCliffGeometry=ReturnType<typeof lifeCliffGeometry>;
function lifeWaterfallGeometry(cliff:LifeCliffGeometry,intensity:number){
 return {...cliff,span:Math.max(1,cliff.channelWidth*.48*(.22+.78*lifeClamp(intensity)))};
}
function lifeWaterfallPoint(g:ReturnType<typeof lifeWaterfallGeometry>,u:number,offset:number,t:number,wind:number){
 const p=lifeClamp(u);
 return g.x+(g.impactX-g.x)*p+g.span*(offset*(.83+.17*p)+.045*Math.sin(p*8+t*1.4)*p+wind*.07*p*p);
}
const LifeCliffField=memo(function LifeCliffField(){
 return <div className="life-celestial-layer" style={{zIndex:LIFE_SCENE_DEPTH.mountains}} aria-hidden="true">
   <div style={{position:"absolute",left:0,top:"var(--life-cliff-top,25%)",width:"var(--life-cliff-width,78%)",height:"var(--life-cliff-height,50%)",isolation:"isolate",filter:"brightness(var(--life-mountain-image-light,1)) contrast(var(--life-mountain-image-contrast,1)) saturate(var(--life-mountain-image-saturation,1)) sepia(var(--life-mountain-image-warmth,0)) hue-rotate(var(--life-mountain-image-hue,0deg))"}}>
     {LIFE_MOUNTAIN_SEASONS.map(season=>{
       const asset=`url("/cliff-waterfall/cliff-waterfall-${season}.webp")`;
       return <div key={season} className="life-mountains-season" style={{backgroundImage:asset,opacity:`var(--life-mountain-season-${season},${season==="spring"?1:0})`}}>
         {LIFE_ENGINE_CONFIG.showLighting&&<div className="life-mountains-season-shade" style={{maskImage:asset}}/>}
       </div>;
     })}
   </div>
 </div>;
});
type LifeWaterfallValues=ReturnType<typeof lifeWaterfallValues>;
type LifeWaterfallPalette={core:string;light:string;shadow:string;mist:string};
type LifeWaterfallState={canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D;width:number;height:number;values:LifeWaterfallValues;cliff:LifeCliffGeometry;palette:LifeWaterfallPalette;reduced:boolean;elapsed:number;clock:number};
const LIFE_WATERFALL_STATES=new WeakMap<HTMLElement,LifeWaterfallState>();
function configureLifeWaterfall(hero:HTMLElement,values:LifeWaterfallValues,cliff:LifeCliffGeometry,palette:LifeWaterfallPalette,elapsed:number){
 const canvas=hero.querySelector<HTMLCanvasElement>("[data-life-waterfall-v2]");
 if(!canvas){LIFE_WATERFALL_STATES.delete(hero);return;}
 let state=LIFE_WATERFALL_STATES.get(hero);
 if(!state||state.canvas!==canvas){
   const ctx=canvas.getContext("2d");if(!ctx)return;
   state={canvas,ctx,width:0,height:0,values,cliff,palette,reduced:false,elapsed,clock:0};LIFE_WATERFALL_STATES.set(hero,state);
 }
 state.values=values;state.cliff=cliff;state.palette=palette;
 state.reduced=lifeReducedMotion(hero);
 const width=Math.max(1,hero.clientWidth),height=Math.max(1,hero.clientHeight),dpr=lifeCanvasDpr(hero);
 const pw=Math.round(width*dpr),ph=Math.round(height*dpr);
 if(canvas.width!==pw||canvas.height!==ph||state.width!==width||state.height!==height){
   canvas.width=pw;canvas.height=ph;state.width=width;state.height=height;ctxTransform(state);
 }
}
function ctxTransform(state:LifeWaterfallState){
 state.ctx.setTransform(state.canvas.width/state.width,0,0,state.canvas.height/state.height,0,0);
}
function renderLifeWaterfall(hero:HTMLElement,elapsed:number){
 const state=LIFE_WATERFALL_STATES.get(hero);if(!state)return;
 const {ctx,width:w,height:h,values:v,palette:p,reduced}=state;
 if(elapsed<state.elapsed)state.clock=0;
 state.clock+=reduced?0:Math.max(0,Math.min(.12,(elapsed-state.elapsed)/1000))*(.42+.95*v.speed);
 state.elapsed=elapsed;
 const t=reduced?0:state.clock;
 ctx.clearRect(0,0,w,h);
 if(v.intensity<.002||v.width<.002)return;
 const g=lifeWaterfallGeometry(state.cliff,v.width),fall=g.bottom-g.top;
 const wind=LIFE_WIND_STATES.get(hero)?.motion;
 const push=(wind?.horizontal??0)*(wind?.strength??0);
 const unit=Math.max(.55,Math.min(1.3,h/420));
 const light=.45+.55*v.ambient;
 const streams=w<620?5:9;
 const point=(u:number,offset:number)=>lifeWaterfallPoint(g,u,offset,t,push);
 // Narrow moving glints follow the existing baked waterfall, not a second opaque curtain.
 ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
 for(let i=0;i<streams;i++){
   const offset=(i/(streams-1)-.5)*1.65;
   const weight=.6+.4*lifeRainHash(i,247);
   const width=Math.max(.45,g.span/streams*(.65-.22*Math.abs(offset))*weight);
   ctx.beginPath();ctx.moveTo(point(0,offset),g.top);
   for(let k=1;k<=24;k++){const u=k/24;ctx.lineTo(point(u,offset),g.top+fall*u);}
   const gradient=ctx.createLinearGradient(0,g.top,0,g.bottom);
   gradient.addColorStop(0,p.shadow);gradient.addColorStop(.18,p.light);gradient.addColorStop(.72,p.core);gradient.addColorStop(1,p.light);
   ctx.strokeStyle=gradient;ctx.lineWidth=width;ctx.globalAlpha=v.intensity*(.07+.13*(1-v.transparency))*weight*light;ctx.stroke();
   ctx.lineWidth=Math.max(.45,width*.37);ctx.strokeStyle=p.core;ctx.globalAlpha=v.intensity*.09*weight*light;ctx.stroke();
 }
 const metres=12,period=lifeWaterFallDuration(metres,v.speed);
 ctx.strokeStyle=p.core;
 const count=Math.ceil(lifeDetailCount(hero,w<620?36:78)*v.intensity);
 for(let i=0;i<count;i++){
   const age=(t+lifeRainHash(i,281)*period)%period;
   const u=lifeWaterFall(age,metres,v.speed)/metres;
   const next=lifeWaterFall(Math.min(period,age+.045+.06*lifeRainHash(i,283)),metres,v.speed)/metres;
   const offset=(lifeRainHash(i,277)-.5)*1.65;
   ctx.globalAlpha=(.12+.25*lifeRainHash(i,287))*v.intensity*light;ctx.lineWidth=unit*(.65+lifeRainHash(i,293)*1.2);
   ctx.beginPath();ctx.moveTo(point(u,offset),g.top+fall*u);ctx.lineTo(point(next,offset),g.top+fall*next);ctx.stroke();
 }
 const impact=point(1,0);
 // Ripples and foam at the shared shoreline-relative river connection.
 ctx.strokeStyle=p.light;ctx.lineWidth=unit*.8;
 for(let i=0;i<4;i++){
   const age=(t+i*.45)%1.8;
   const ripple=lifeWaterRipple(age,v.foam);
   ctx.globalAlpha=ripple.opacity*.52*light;ctx.beginPath();ctx.ellipse(impact,g.bottom+unit*2,(ripple.radius+g.span*.38)*unit,ripple.radius*.19*unit,0,0,Math.PI*2);ctx.stroke();
 }
 ctx.fillStyle=p.core;
 for(let i=0;i<Math.ceil((w<620?16:35)*v.foam);i++){
   const age=(t+lifeRainHash(i,307)*1.8)%1.8;
   const x=impact+(lifeRainHash(i,311)-.5)*(g.span+age*28*unit)+push*age*5*unit;
   ctx.globalAlpha=(1-age/1.8)*v.foam*.53*light;ctx.beginPath();ctx.ellipse(x,g.bottom+lifeRainHash(i,313)*5*unit,unit*(1+lifeRainHash(i,317)*3),unit*.65,0,0,Math.PI*2);ctx.fill();
 }
 for(let i=0;i<Math.ceil((w<620?16:36)*v.spray);i++){
   const age=(t+lifeRainHash(i,331)*1.35)%1.35;
   const shot=lifeWaterSpray(age,2+lifeRainHash(i,337)*3.5,.55+lifeRainHash(i,347)*2.04,push);
   if(shot.y<0)continue;
   ctx.globalAlpha=(1-age/1.35)*v.spray*.7*light;
   ctx.beginPath();ctx.arc(impact+shot.x*fall/metres,g.bottom-shot.y*fall/metres,unit*(.4+lifeRainHash(i,349)*.85),0,Math.PI*2);ctx.fill();
 }
 ctx.globalAlpha=1;
 for(let i=0;i<4;i++){
   const phase=(t*.22+i/4)%1;
   const radius=Math.max(1,(g.span*.65+unit*14)*(1+phase*.9));
   const cx=impact+push*phase*radius*.9+(i-1.5)*g.span*.22,cy=g.bottom-phase*unit*24;
   const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,radius);
   glow.addColorStop(0,p.mist);glow.addColorStop(1,"transparent");
   ctx.globalAlpha=v.mist*(1-phase)*.25*light;ctx.fillStyle=glow;
   ctx.fillRect(cx-radius,cy-radius,radius*2,radius*2);
 }
 ctx.restore();
}
const LifeWaterfallField=memo(function LifeWaterfallField(){
 return <div className="life-celestial-layer" style={{zIndex:LIFE_SCENE_DEPTH.water}} aria-hidden="true"><canvas data-life-waterfall-v2 style={{display:"block",width:"100%",height:"100%"}}/></div>;
});


type LifeRiverOptions={custom:boolean;level:number;speed:number;ripples:number;clarity:number;reflection:number;turbulence:number;foam:number};
const LIFE_RIVER_OPTIONS:LifeRiverOptions={custom:false,level:.5,speed:.5,ripples:.5,clarity:.5,reflection:.5,turbulence:.5,foam:.5};
function lifeRiverValues(water:LifeWaterValues,waterfall:LifeWaterfallValues,options:LifeRiverOptions){
 const level=lifeClamp(options.custom?options.level:water.depth);
 const speed=lifeClamp(options.custom?options.speed:water.speed);
 const clarity=lifeClamp(options.custom?options.clarity:water.transparency);
 const reflection=lifeClamp(options.custom?options.reflection:water.reflection);
 const ripples=lifeClamp(options.custom?options.ripples:water.waves);
 const turbulence=lifeClamp(options.custom?options.turbulence:water.turbulence);
 const foam=lifeClamp(options.custom?options.foam:.15+.45*turbulence+.25*waterfall.foam);
 return {level,speed,clarity,reflection,ripples,turbulence,foam,rain:water.rain,ambient:water.ambient,impact:waterfall.intensity*waterfall.foam};
}
function lifeRiverEdge(x:number,w:number,h:number,level:number){
 const u=lifeClamp(x/Math.max(1,w)),c=LIFE_COMPOSITION.river;
 return h*(c.base-c.levelRise*lifeClamp(level)+c.wave1*Math.sin(u*9)+c.wave2*Math.cos(u*17));
}
function lifeRiverCurrent(depth:number,speed:number,wind:number){
 const d=lifeClamp(depth);
 return speed*(9+43*Math.sin(Math.PI*d)**.7)+wind*(2+9*d);
}
function lifeRiverShimmer(x:number,y:number,t:number,ripples:number){
 return Math.sin(x*.035+y*.08-t*2.2)*ripples*2+Math.sin(x*.077-y*.13+t*1.3)*ripples*.8;
}
type LifeRiverValues=ReturnType<typeof lifeRiverValues>;
type LifeRiverPalette={shallow:string;deep:string;bank:string;land:string;sky:string;glint:string;foam:string;solar:string;lunar:string;sunX:number;moonX:number;sun:number;moon:number};
type LifeRiverState={canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D;width:number;height:number;values:LifeRiverValues;waterfall:LifeWaterfallValues;cliff:LifeCliffGeometry;palette:LifeRiverPalette;elapsed:number;clock:number;travel:number;windTravel:number;reduced:boolean};
const LIFE_RIVER_STATES=new WeakMap<HTMLElement,LifeRiverState>();
function configureLifeRiver(hero:HTMLElement,values:LifeRiverValues,waterfall:LifeWaterfallValues,cliff:LifeCliffGeometry,palette:LifeRiverPalette,elapsed:number){
 const canvas=hero.querySelector<HTMLCanvasElement>("[data-life-river-v2]");
 if(!canvas){LIFE_RIVER_STATES.delete(hero);return;}
 let state=LIFE_RIVER_STATES.get(hero);
 if(!state||state.canvas!==canvas){
   const ctx=canvas.getContext("2d");if(!ctx)return;
   state={canvas,ctx,width:0,height:0,values,waterfall,cliff,palette,elapsed,clock:0,travel:0,windTravel:0,reduced:false};
   LIFE_RIVER_STATES.set(hero,state);
 }
 state.values=values;state.waterfall=waterfall;state.cliff=cliff;state.palette=palette;
 state.reduced=lifeReducedMotion(hero);
 const width=Math.max(1,hero.clientWidth),height=Math.max(1,hero.clientHeight),dpr=lifeCanvasDpr(hero);
 const pw=Math.round(width*dpr),ph=Math.round(height*dpr);
 if(canvas.width!==pw||canvas.height!==ph||state.width!==width||state.height!==height){
   canvas.width=pw;canvas.height=ph;state.width=width;state.height=height;state.ctx.setTransform(pw/width,0,0,ph/height,0,0);
 }
}
function renderLifeRiver(hero:HTMLElement,elapsed:number){
 const state=LIFE_RIVER_STATES.get(hero);if(!state)return;
 const {ctx,width:w,height:h,values:v,palette:p,waterfall,reduced}=state;
 const wind=LIFE_WIND_STATES.get(hero)?.motion,push=(wind?.horizontal??0)*(wind?.strength??0);
 if(elapsed<state.elapsed){state.clock=0;state.travel=0;state.windTravel=0;}
 const dt=reduced?0:Math.max(0,Math.min(.12,(elapsed-state.elapsed)/1000));
 state.elapsed=elapsed;state.clock+=dt;state.travel+=dt*v.speed;state.windTravel+=dt*push;
 const t=state.clock,unit=Math.max(.5,Math.min(1.3,h/420)),edge=(x:number)=>lifeRiverEdge(x,w,h,v.level)+lifeWaterWave(x,t,v.ripples,v.turbulence)*unit*.45;
 ctx.clearRect(0,0,w,h);if(v.level<.002)return;
 const trace=()=>{ctx.beginPath();ctx.moveTo(0,edge(0));for(let x=12;x<w;x+=12)ctx.lineTo(x,edge(x));ctx.lineTo(w,edge(w));};
 const top=h*(LIFE_COMPOSITION.river.base-LIFE_COMPOSITION.river.levelRise*v.level),depth=h-top;
 // A temporary narrow bank beneath the future landscape art.
 trace();ctx.strokeStyle=p.bank;ctx.lineWidth=unit*7;ctx.stroke();
 ctx.save();trace();ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();ctx.clip();
 const gradient=ctx.createLinearGradient(0,top,0,h);gradient.addColorStop(0,p.shallow);gradient.addColorStop(.32,p.shallow);gradient.addColorStop(1,p.deep);
 ctx.fillStyle=gradient;ctx.fillRect(0,top-h*.06,w,h);
 // Environmental palette reflection, stylized ridge shapes with surface distortion.
 ctx.fillStyle=p.sky;ctx.globalAlpha=v.reflection*.22;ctx.fillRect(0,top-h*.03,w,depth*.45);
 ctx.fillStyle=p.land;
 for(let i=0;i<3;i++){
   ctx.beginPath();ctx.moveTo(0,top-h*.04);
   for(let x=0;x<w+20;x+=20){const y=top+depth*(.12+i*.11+.08*Math.sin(x/w*18+i*2)+.045*Math.sin(x/w*47+i))+lifeRiverShimmer(x,top,t,v.ripples)*unit;ctx.lineTo(x,y);}
   ctx.lineTo(w,top-h*.04);ctx.closePath();ctx.globalAlpha=v.reflection*(.16-i*.035);ctx.fill();
 }
 // Shallow sediment/pebbles show through clear water near the bank.
 ctx.fillStyle=p.bank;ctx.globalAlpha=v.clarity*.15;
 for(let i=0;i<30;i++){const x=lifeRainHash(i,401)*w,y=edge(x)+depth*lifeRainHash(i,409)*.29;ctx.beginPath();ctx.ellipse(x,y,unit*(2+lifeRainHash(i,419)*6),unit,0,0,Math.PI*2);ctx.fill();}
 // Separate Sun and Moon reflection tracks, broken into moving specular streaks.
 for(const [source,amount,color] of [[p.sunX,p.sun,p.solar],[p.moonX,p.moon,p.lunar]] as const){
   if(amount*v.reflection<.001)continue;
   const cx=source*w/100;
   ctx.strokeStyle=color;
   for(let i=0;i<(w<620?15:30);i++){
     const d=(i+.5)/(w<620?15:30),y=top+depth*d;
     const span=unit*(4+24*d)*(1+v.ripples);
     const x=cx+lifeRiverShimmer(i*21,y,t,v.ripples)*span*.45+(lifeRainHash(i,421)-.5)*span;
     ctx.globalAlpha=lifeClamp(amount*v.reflection*(.65-.25*d));ctx.lineWidth=unit*(.5+d);
     ctx.beginPath();ctx.moveTo(x-span,y);ctx.lineTo(x+span,y);ctx.stroke();
   }
 }
 ctx.strokeStyle=p.glint;
 const count=lifeDetailCount(hero,w<620?36:78);
 for(let i=0;i<count;i++){
   const d=lifeRainHash(i,431),y=top+depth*d;
   const velocity=lifeRiverCurrent(d,1,0),windVelocity=lifeRiverCurrent(d,0,1);
   const span=unit*(5+lifeRainHash(i,433)*26)*(1+d);
   const period=w+2*span;
   const x=((lifeRainHash(i,439)*period+state.travel*velocity+state.windTravel*windVelocity)%period+period)%period-span;
   ctx.globalAlpha=(.045+.20*v.ripples)*(.35+.65*v.ambient);ctx.lineWidth=unit*(.45+.45*d);
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+span*.5,y+lifeRiverShimmer(x,y,t,v.ripples)*unit,x+span,y);ctx.stroke();
 }
 // Small bank eddies around seeded shallow obstacles.
 for(let i=0;i<Math.ceil(v.turbulence*(w<620?5:10));i++){
   const x=lifeRainHash(i,443)*w,y=edge(x)+unit*(4+lifeRainHash(i,449)*7);
   const age=(t*.65+lifeRainHash(i,457)*1.8)%1.8,r=lifeWaterRipple(age,v.turbulence);
   ctx.globalAlpha=r.opacity*.26;ctx.lineWidth=unit*.65;ctx.beginPath();ctx.ellipse(x+age*v.speed*8,y,r.radius*unit*.65,r.radius*unit*.15,0,0,Math.PI*2);ctx.stroke();
 }
 for(let i=0;i<Math.ceil(v.rain*(w<620?15:32));i++){
   const age=(t+lifeRainHash(i,461)*1.8)%1.8,r=lifeWaterRipple(age,v.rain);
   ctx.globalAlpha=r.opacity*.35;ctx.lineWidth=unit*.6;ctx.beginPath();ctx.ellipse(lifeRainHash(i,463)*w,top+lifeRainHash(i,467)*depth,r.radius*unit,r.radius*unit*.22,0,0,Math.PI*2);ctx.stroke();
 }
 const falls=lifeWaterfallGeometry(state.cliff,waterfall.width);
 const fallClock=LIFE_WATERFALL_STATES.get(hero)?.clock??t;
 const impactX=lifeWaterfallPoint(falls,1,0,fallClock,push);
 const impactY=falls.bottom;
 if(LIFE_ENGINE_CONFIG.showWaterfall&&waterfall.width>.002&&v.impact>.001){
   ctx.strokeStyle=p.foam;
   for(let i=0;i<3;i++){
     const age=(t+i*.6)%1.8,r=lifeWaterRipple(age,v.impact);
     ctx.globalAlpha=r.opacity*.43;ctx.lineWidth=unit;ctx.beginPath();ctx.ellipse(impactX+age*v.speed*12,impactY,r.radius*unit+falls.span*.35,r.radius*unit*.22,0,0,Math.PI*2);ctx.stroke();
   }
   ctx.fillStyle=p.foam;
   for(let i=0;i<Math.ceil((w<620?14:30)*v.foam*v.impact);i++){
     const age=(t*.45+lifeRainHash(i,479)*2.2)%2.2;
     const x=impactX+age*(10+v.speed*40)+(lifeRainHash(i,487)-.5)*falls.span;
     const y=impactY+(lifeRainHash(i,491)-.5)*unit*(5+age*6);
     ctx.globalAlpha=(1-age/2.2)*v.foam*.58;ctx.beginPath();ctx.ellipse(x,y,unit*(1+lifeRainHash(i,499)*3),unit*.65,0,0,Math.PI*2);ctx.fill();
   }
 }
 ctx.restore();ctx.globalAlpha=1;
 trace();ctx.strokeStyle=p.glint;ctx.lineWidth=unit*.7;ctx.globalAlpha=.22+.12*v.turbulence;ctx.stroke();ctx.globalAlpha=1;
}
const LifeRiverField=memo(function LifeRiverField(){
 return <div className="life-celestial-layer" style={{zIndex:LIFE_SCENE_DEPTH.water}} aria-hidden="true"><canvas data-life-river-v2 style={{display:"block",width:"100%",height:"100%"}}/></div>;
});


type LifeLandscapeOptions={custom:boolean;density:number;height:number;color:number;moisture:number;sensitivity:number;rocks:number;bank:number};
const LIFE_LANDSCAPE_OPTIONS:LifeLandscapeOptions={custom:false,density:.5,height:.5,color:.5,moisture:.5,sensitivity:.72,rocks:.55,bank:.5};
function lifeLandscapeValues(grass:number,moisture:number,green:number,rain:number,options:LifeLandscapeOptions){
 const wet=lifeClamp(options.custom?options.moisture:moisture+.20*rain);
 return {density:lifeClamp(options.custom?options.density:.12+.88*grass),height:lifeClamp(options.custom?options.height:.20+.80*grass),color:lifeClamp(options.custom?options.color:green),moisture:wet,sensitivity:lifeClamp(options.custom?options.sensitivity:.72),rocks:lifeClamp(options.custom?options.rocks:.55),bank:lifeClamp(options.custom?options.bank:.20+.80*grass)};
}
function lifeLandscapeEdge(x:number,w:number,h:number){
 const u=lifeClamp(x/Math.max(1,w)),c=LIFE_COMPOSITION.land;
 return h*(c.base-c.slope*Math.pow(u,c.curve)+c.wave1*Math.sin(u*16)+c.wave2*Math.cos(u*27));
}
function lifeGrassBend(clock:number,phase:number,wind:number,sensitivity:number,height:number){
 const sway=Math.sin(clock*1.8+phase)*.14+Math.sin(clock*3.7+phase*.62)*.06;
 return height*sensitivity*(wind*.62+sway*(.12+.88*Math.abs(wind)));
}
type LifeLandscapeValues=ReturnType<typeof lifeLandscapeValues>;
type LifeLandscapePalette={soil:string;soilDeep:string;grass:string;grassLight:string;grassDeep:string;stone:string;stoneDark:string;wet:string;shadow:number;direction:number};
type LifeLandscapeState={canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D;width:number;height:number;values:LifeLandscapeValues;palette:LifeLandscapePalette;river:LifeRiverValues;elapsed:number;clock:number;reduced:boolean};
const LIFE_LANDSCAPE_STATES=new WeakMap<HTMLElement,LifeLandscapeState>();
function configureLifeLandscape(hero:HTMLElement,values:LifeLandscapeValues,river:LifeRiverValues,palette:LifeLandscapePalette,elapsed:number){
 const canvas=hero.querySelector<HTMLCanvasElement>("[data-life-landscape-v2]");
 if(!canvas){LIFE_LANDSCAPE_STATES.delete(hero);return;}
 let state=LIFE_LANDSCAPE_STATES.get(hero);
 if(!state||state.canvas!==canvas){
   const ctx=canvas.getContext("2d");if(!ctx)return;
   state={canvas,ctx,width:0,height:0,values,palette,river,elapsed,clock:0,reduced:false};LIFE_LANDSCAPE_STATES.set(hero,state);
 }
 state.values=values;state.palette=palette;state.river=river;state.reduced=lifeReducedMotion(hero);
 const width=Math.max(1,hero.clientWidth),height=Math.max(1,hero.clientHeight),dpr=lifeCanvasDpr(hero);
 const pw=Math.round(width*dpr),ph=Math.round(height*dpr);
 if(canvas.width!==pw||canvas.height!==ph||state.width!==width||state.height!==height){
   canvas.width=pw;canvas.height=ph;state.width=width;state.height=height;state.ctx.setTransform(pw/width,0,0,ph/height,0,0);
 }
}
function renderLifeLandscape(hero:HTMLElement,elapsed:number){
 const state=LIFE_LANDSCAPE_STATES.get(hero);if(!state)return;
 const {ctx,width:w,height:h,values:v,palette:p,river,reduced}=state;
 if(elapsed<state.elapsed)state.clock=0;
 state.clock+=reduced?0:Math.max(0,Math.min(.12,(elapsed-state.elapsed)/1000));state.elapsed=elapsed;
 const t=state.clock,unit=Math.max(.5,Math.min(1.5,h/420)),mobile=w<620;
 const wind=LIFE_WIND_STATES.get(hero)?.motion,push=(wind?.horizontal??0)*(wind?.strength??0);
 const edge=(x:number)=>lifeLandscapeEdge(x,w,h);
 const bankEdge=(x:number)=>lifeRiverEdge(x,w,h,river.level);
 const trace=()=>{ctx.beginPath();ctx.moveTo(0,edge(0));for(let x=12;x<w;x+=12)ctx.lineTo(x,edge(x));ctx.lineTo(w,edge(w));ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();};
 ctx.clearRect(0,0,w,h);ctx.save();
 // A narrow far bank, following the river boundary instead of covering the channel.
 if(river.level>.002){
   ctx.beginPath();ctx.moveTo(0,bankEdge(0)-unit*5);
   for(let x=12;x<w;x+=12)ctx.lineTo(x,bankEdge(x)-unit*5);
   ctx.lineTo(w,bankEdge(w)-unit*5);ctx.lineTo(w,bankEdge(w)+unit);
   for(let x=w-12;x>0;x-=12)ctx.lineTo(x,bankEdge(x)+unit);
   ctx.lineTo(0,bankEdge(0)+unit);ctx.closePath();ctx.fillStyle=p.soilDeep;ctx.fill();
 }
 // Temporary foreground peninsula, right of the waterfall and in front of the river.
 trace();const soil=ctx.createLinearGradient(0,h*.80,0,h);
 soil.addColorStop(0,p.grass);soil.addColorStop(.32,p.soil);soil.addColorStop(1,p.soilDeep);
 ctx.fillStyle=soil;ctx.fill();ctx.save();trace();ctx.clip();
 for(let i=0;i<lifeDetailCount(hero,mobile?38:80);i++){
   const x=w*(.46+.54*lifeRainHash(i,521)),y=edge(x)+(h-edge(x))*lifeRainHash(i,523);
   if(y>h||edge(x)>h)continue;
   ctx.fillStyle=i%3===0?p.wet:p.grassDeep;ctx.globalAlpha=i%3===0?v.moisture*.22:.13;
   ctx.beginPath();ctx.ellipse(x,y,unit*(4+lifeRainHash(i,541)*20),unit*(1+lifeRainHash(i,547)*4),-.08,0,Math.PI*2);ctx.fill();
 }
 ctx.globalAlpha=1;
 // Fixed seeded rocks: lighting direction determines the cast shadow and bright face.
 for(let i=0;i<lifeDetailCount(hero,mobile?18:34);i++){
   if(lifeRainHash(i,557)>v.rocks)continue;
   const x=w*(.55+.45*lifeRainHash(i,563)),y=edge(x)+(h-edge(x))*lifeRainHash(i,569);
   if(edge(x)>h||y>h)continue;
   const r=unit*(2+lifeRainHash(i,571)*9),height=r*(.42+.35*lifeRainHash(i,577));
   ctx.fillStyle=p.stoneDark;ctx.globalAlpha=.14+.40*p.shadow;ctx.beginPath();ctx.ellipse(x+(50-p.direction)/50*r*.9,y+r*.28,r*1.35,r*.35,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
   const grad=ctx.createLinearGradient(x-r,y-height,x+r,y);grad.addColorStop(p.direction<50?0:1,p.stone);grad.addColorStop(p.direction<50?1:0,p.stoneDark);
   ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x-r*.62,y-height*.75);ctx.lineTo(x+r*.1,y-height);ctx.lineTo(x+r*.78,y-height*.56);ctx.lineTo(x+r,y);ctx.closePath();ctx.fill();
 }
 ctx.restore();
 const clump=(i:number,x:number,y:number,scale:number)=>{
   const height=unit*(2.4+10*v.height)*scale;
   const phase=lifeRainHash(i,587)*Math.PI*2;
   const bend=lifeGrassBend(t,phase,push,v.sensitivity,height);
   for(let j=0;j<(mobile?3:5);j++){
     const a=j-2,base=x+a*unit*.68;
     const size=height*(.45+.55*lifeRainHash(i*7+j,593));
     const tip=base+a*size*.21+bend*(.7+.3*lifeRainHash(i*7+j,599));
     ctx.fillStyle=[p.grassDeep,p.grass,p.grassLight][(i+j)%3];
     ctx.beginPath();ctx.moveTo(base-unit*.48,y);ctx.quadraticCurveTo(base+bend*.2,y-size*.55,tip,y-size);ctx.quadraticCurveTo(base+bend*.4+unit*.55,y-size*.42,base+unit*.46,y);ctx.closePath();ctx.fill();
   }
 };
 if(v.height>.001){
   // Stable clustered distribution; density fades clumps instead of moving the roots.
   for(let i=0;i<lifeDetailCount(hero,mobile?105:240);i++){
     const x=w*(.48+.52*lifeRainHash(i,601)),top=edge(x);
     if(top>=h)continue;
     const cluster=.55+.45*Math.sin(x/w*39+Math.sin(x/w*13)*2);
     if(lifeRainHash(i,607)>v.density*(.60+.40*cluster))continue;
     const y=top+(h-top)*lifeRainHash(i,613);
     clump(i,x,y,.55+.65*lifeRainHash(i,617));
   }
   if(river.level>.002)for(let i=0;i<lifeDetailCount(hero,mobile?42:86);i++){
     if(lifeRainHash(i,619)>v.bank)continue;
     const x=lifeRainHash(i,631)*w,y=bankEdge(x)-unit*(2+lifeRainHash(i,641)*4);
     clump(i+300,x,y,.38+.25*lifeRainHash(i,643));
   }
 }
 ctx.restore();
}
const LifeLandscapeField=memo(function LifeLandscapeField(){
 return <div className="life-celestial-layer" style={{zIndex:LIFE_SCENE_DEPTH.foreground}} aria-hidden="true"><canvas data-life-landscape-v2 style={{display:"block",width:"100%",height:"100%"}}/></div>;
});


type LifeBanyanOptions={custom:boolean;scale:number;density:number;color:number;leafMotion:number;flex:number;roots:number;moisture:number;shadow:number};
const LIFE_BANYAN_OPTIONS:LifeBanyanOptions={custom:false,scale:.62,density:.7,color:.5,leafMotion:.72,flex:.42,roots:.78,moisture:.5,shadow:1};
function lifeBanyanValues(leaves:number,green:number,moisture:number,rain:number,shadow:number,options:LifeBanyanOptions){
 return {scale:lifeClamp(options.custom?options.scale:.62),density:.45+.55*lifeClamp(options.custom?options.density:leaves),color:lifeClamp(options.custom?options.color:green),leafMotion:lifeClamp(options.custom?options.leafMotion:.72),flex:lifeClamp(options.custom?options.flex:.42),roots:lifeClamp(options.custom?options.roots:.78),moisture:lifeClamp(options.custom?options.moisture:moisture+.25*rain),shadow:lifeClamp(options.custom?options.shadow:1)*shadow};
}
function lifeBanyanGeometry(w:number,h:number,scale:number){
 const c=LIFE_COMPOSITION.tree,x=lifeSceneLayout(w,h).treeX;
 const y=Math.min(h*c.maxGround,lifeLandscapeEdge(x,w,h)+h*c.groundOffset);
 const size=Math.min(Math.min(w*c.width,h*c.height)*(.55+.72*lifeClamp(scale)),(w-x)/c.crown,x/c.crown,y*.94);
 return {x,y,size};
}
function lifeBanyanSway(clock:number,phase:number,wind:number,flex:number){
 return flex*(wind*.075+Math.sin(clock*1.35+phase)*.017*(.2+.8*Math.abs(wind)));
}
type LifeBanyanValues=ReturnType<typeof lifeBanyanValues>;
type LifeBanyanPalette={bark:string;barkLight:string;barkDark:string;root:string;deep:string;mid:string;light:string;shadow:string;direction:number;gloss:string;ambient:number};
type LifeBanyanState={canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D;width:number;height:number;values:LifeBanyanValues;palette:LifeBanyanPalette;elapsed:number;clock:number;reduced:boolean};
const LIFE_BANYAN_STATES=new WeakMap<HTMLElement,LifeBanyanState>();
const LIFE_BANYAN_CROWN=[
 [-.36,-.63,.22,.13],[-.24,-.76,.24,.16],[-.05,-.82,.25,.16],[.18,-.78,.24,.15],[.36,-.62,.23,.14],[-.13,-.59,.25,.14],[.15,-.57,.23,.13],[-.40,-.51,.18,.10],[.40,-.49,.18,.10]
] as const;
function configureLifeBanyan(hero:HTMLElement,values:LifeBanyanValues,palette:LifeBanyanPalette,elapsed:number){
 const canvas=hero.querySelector<HTMLCanvasElement>("[data-life-banyan-v2]");
 if(!canvas){LIFE_BANYAN_STATES.delete(hero);return;}
 let state=LIFE_BANYAN_STATES.get(hero);
 if(!state||state.canvas!==canvas){
   const ctx=canvas.getContext("2d");if(!ctx)return;
   state={canvas,ctx,width:0,height:0,values,palette,elapsed,clock:0,reduced:false};LIFE_BANYAN_STATES.set(hero,state);
 }
 state.values=values;state.palette=palette;state.reduced=lifeReducedMotion(hero);
 const width=Math.max(1,hero.clientWidth),height=Math.max(1,hero.clientHeight),dpr=lifeCanvasDpr(hero);
 const pw=Math.round(width*dpr),ph=Math.round(height*dpr);
 if(canvas.width!==pw||canvas.height!==ph||state.width!==width||state.height!==height){
   canvas.width=pw;canvas.height=ph;state.width=width;state.height=height;state.ctx.setTransform(pw/width,0,0,ph/height,0,0);
 }
}
function renderLifeBanyan(hero:HTMLElement,elapsed:number){
 const state=LIFE_BANYAN_STATES.get(hero);if(!state)return;
 const {ctx,width:w,height:h,values:v,palette:p,reduced}=state;
 if(elapsed<state.elapsed)state.clock=0;
 state.clock+=reduced?0:Math.max(0,Math.min(.12,(elapsed-state.elapsed)/1000));state.elapsed=elapsed;
 const wind=LIFE_WIND_STATES.get(hero)?.motion,push=reduced?0:(wind?.horizontal??0)*(wind?.strength??0);
 const t=state.clock,g=lifeBanyanGeometry(w,h,v.scale),size=g.size;
 const sway=reduced?0:lifeBanyanSway(t,0,push,v.flex);
 const bend=(x:number,y:number)=>x+sway*Math.pow(Math.max(0,-y),1.5);
 ctx.clearRect(0,0,w,h);
 // Cast shadow is clipped to the existing procedural foreground contour.
 if(v.shadow>.001){
   ctx.save();ctx.beginPath();ctx.moveTo(0,lifeLandscapeEdge(0,w,h));
   for(let x=12;x<w;x+=12)ctx.lineTo(x,lifeLandscapeEdge(x,w,h));
   ctx.lineTo(w,lifeLandscapeEdge(w,w,h));ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();ctx.clip();
   const dx=(50-p.direction)/50*size*.38;
   ctx.fillStyle=p.shadow;ctx.globalAlpha=v.shadow*.48;
   ctx.beginPath();ctx.ellipse(g.x+dx,g.y+size*.025,size*.42,size*.055,.07,0,Math.PI*2);ctx.fill();ctx.restore();
 }
 ctx.save();ctx.translate(g.x,g.y);ctx.scale(size,size);ctx.lineCap="round";ctx.lineJoin="round";
 const branch=(x:number,y:number,cx:number,cy:number,ex:number,ey:number,width:number,color:string)=>{
   ctx.beginPath();ctx.moveTo(bend(x,y),y);ctx.quadraticCurveTo(bend(cx,cy),cy,bend(ex,ey),ey);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 };
 // Irregular buttressed trunk, with a lit bark face and dark furrows.
 const bark=ctx.createLinearGradient(-.085,0,.085,0);
 bark.addColorStop(0,p.direction<50?p.barkLight:p.barkDark);bark.addColorStop(.45,p.bark);bark.addColorStop(1,p.direction<50?p.barkDark:p.barkLight);
 ctx.fillStyle=bark;ctx.beginPath();ctx.moveTo(-.15,.008);ctx.bezierCurveTo(-.065,-.07,-.06,-.24,bend(-.045,-.47),-.47);ctx.lineTo(bend(.065,-.49),-.49);ctx.bezierCurveTo(.03,-.26,.09,-.07,.145,.008);ctx.quadraticCurveTo(.012,-.024,-.15,.008);ctx.fill();
 for(let i=0;i<9;i++){
   const x=-.045+i*.011;branch(x,.001,x*.8,-.16,x*.55,-.38-lifeRainHash(i,701)*.08,.003+(i%3)*.002,i%3===0?p.barkLight:p.barkDark);
 }
 for(let i=0;i<7;i++){
   const [cx,cy]=LIFE_BANYAN_CROWN[i];
   branch(0,-.29,cx*.33,-.48,cx,cy,.035-(i%3)*.005,p.barkDark);
   branch(0,-.29,cx*.33,-.48,cx,cy,.021-(i%3)*.003,p.bark);
   for(let j=0;j<2;j++)branch(cx*.62,cy*.84,cx+(j-.5)*.05,cy+.02,cx+(j-.5)*.14,cy-.055,.008,p.bark);
 }
 // Aerial roots hang from the canopy; selected mature roots reach the same ground.
 for(let i=0;i<lifeDetailCount(hero,w<620?12:23);i++){
   if(lifeRainHash(i,709)>v.roots)continue;
   const x=(lifeRainHash(i,719)-.5)*.83,y=-.51-lifeRainHash(i,727)*.12;
   const mature=i%4===0;
   const rootGround=lifeLandscapeEdge(g.x+x*size,w,h);
   const end=mature?Math.min(.015,(Math.max(rootGround,g.y-size*.02)-g.y)/size+.014):y+.18+lifeRainHash(i,733)*.31;
   const rootTip=mature?x:x+push*v.flex*.035;
   branch(x,y,x-.022,y+(end-y)*.55,rootTip,end,mature?.014:.004+lifeRainHash(i,739)*.004,p.root);
 }
 // Seeded leaf clusters maintain their positions as seasonal density changes.
 for(let i=0;i<LIFE_BANYAN_CROWN.length;i++){
   const [cx,cy,rx,ry]=LIFE_BANYAN_CROWN[i];
   ctx.fillStyle=p.deep;ctx.globalAlpha=.92;
   ctx.beginPath();ctx.ellipse(bend(cx,cy),cy,rx*.72,ry*.72,0,0,Math.PI*2);ctx.fill();
   const count=lifeDetailCount(hero,w<620?24:47);
   for(let j=0;j<count;j++){
     const index=i*53+j;
     if(lifeRainHash(index,743)>v.density)continue;
     const a=lifeRainHash(index,751)*Math.PI*2,r=Math.sqrt(lifeRainHash(index,757));
     const phase=lifeRainHash(index,761)*Math.PI*2;
     const flutter=reduced?0:v.leafMotion*(.003+.013*Math.abs(push))*Math.sin(t*3.1+phase);
     const x=cx+Math.cos(a)*rx*r,y=cy+Math.sin(a)*ry*r;
     const leaf=.019+.022*lifeRainHash(index,769);
     ctx.globalAlpha=.94;ctx.fillStyle=[p.deep,p.mid,p.light][(index+Math.floor(r*3))%3];
     ctx.beginPath();ctx.ellipse(bend(x,y)+flutter,y+flutter*.27,leaf,leaf*(.55+.25*lifeRainHash(index,773)),a+flutter*13,0,Math.PI*2);ctx.fill();
     if(index%7===0&&v.moisture>.2){ctx.globalAlpha=v.moisture*p.ambient*.22;ctx.fillStyle=p.gloss;ctx.beginPath();ctx.ellipse(bend(x,y)+flutter-leaf*.18,y-leaf*.13,leaf*.42,leaf*.13,a,0,Math.PI*2);ctx.fill();}
   }
 }
 ctx.restore();
}
const LifeBanyanField=memo(function LifeBanyanField(){
 return <div className="life-celestial-layer" style={{zIndex:LIFE_SCENE_DEPTH.foreground}} aria-hidden="true"><canvas data-life-banyan-v2 style={{display:"block",width:"100%",height:"100%"}}/></div>;
});


type LifePlantOptions={custom:boolean;flowers:number;size:number;bloom:number;plants:number;bushes:number;height:number;wind:number;moisture:number};
const LIFE_PLANT_OPTIONS:LifePlantOptions={custom:false,flowers:.5,size:.5,bloom:.5,plants:.5,bushes:.5,height:.5,wind:.72,moisture:.5};
function lifePlantValues(bloom:number,grass:number,green:number,moisture:number,rain:number,options:LifePlantOptions){
 return {flowers:lifeClamp(options.custom?options.flowers:.12+.88*bloom),size:lifeClamp(options.custom?options.size:.25+.55*grass),bloom:lifeClamp(options.custom?options.bloom:bloom),plants:lifeClamp(options.custom?options.plants:.15+.85*grass),bushes:lifeClamp(options.custom?options.bushes:.18+.60*green),height:lifeClamp(options.custom?options.height:.22+.78*grass),wind:lifeClamp(options.custom?options.wind:.72),moisture:lifeClamp(options.custom?options.moisture:moisture+.22*rain),green:lifeClamp(green),rain:lifeClamp(rain)};
}
function lifeFlowerOpening(altitude:number,kind:number,bloom:number,rain:number){
 const daylight=lifeSmooth((altitude+5)/22);
 const opening=kind===1?.75+.25*daylight:kind===3?.48+.52*daylight:.18+.82*daylight;
 return lifeClamp(bloom*opening*(1-.30*rain));
}
function lifePlantSway(t:number,phase:number,push:number,sensitivity:number,height:number){
 return height*sensitivity*(push*.33+(.025+.10*Math.abs(push))*Math.sin(t*2.2+phase));
}
type LifePlantValues=ReturnType<typeof lifePlantValues>;
type LifePlantPalette={stem:string;deep:string;leaf:string;light:string;petals:string[];centre:string;wet:string;shadow:string;direction:number;shadowStrength:number;ambient:number;altitude:number};
type LifePlantState={canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D;width:number;height:number;values:LifePlantValues;palette:LifePlantPalette;river:LifeRiverValues;banyan:LifeBanyanValues;elapsed:number;clock:number;reduced:boolean};
const LIFE_PLANT_STATES=new WeakMap<HTMLElement,LifePlantState>();
function configureLifePlants(hero:HTMLElement,values:LifePlantValues,river:LifeRiverValues,banyan:LifeBanyanValues,palette:LifePlantPalette,elapsed:number){
 const canvas=hero.querySelector<HTMLCanvasElement>("[data-life-plants-v2]");
 if(!canvas){LIFE_PLANT_STATES.delete(hero);return;}
 let state=LIFE_PLANT_STATES.get(hero);
 if(!state||state.canvas!==canvas){
   const ctx=canvas.getContext("2d");if(!ctx)return;
   state={canvas,ctx,width:0,height:0,values,palette,river,banyan,elapsed,clock:0,reduced:false};LIFE_PLANT_STATES.set(hero,state);
 }
 state.values=values;state.palette=palette;state.river=river;state.banyan=banyan;
 state.reduced=lifeReducedMotion(hero);
 const width=Math.max(1,hero.clientWidth),height=Math.max(1,hero.clientHeight),dpr=lifeCanvasDpr(hero);
 const pw=Math.round(width*dpr),ph=Math.round(height*dpr);
 if(canvas.width!==pw||canvas.height!==ph||state.width!==width||state.height!==height){
   canvas.width=pw;canvas.height=ph;state.width=width;state.height=height;state.ctx.setTransform(pw/width,0,0,ph/height,0,0);
 }
}
let lifePlantRootGeometry="";
const LIFE_PLANT_ROOT_CACHE=new Map<string,{x:number;y:number;valid:boolean}>();
function lifePlantRoot(i:number,salt:number,bank:boolean,w:number,h:number,unit:number,river:LifeRiverValues,banyan:LifeBanyanValues){
 const geometry=`${w}:${h}:${unit}:${river.level}:${banyan.scale}`;
 if(lifePlantRootGeometry!==geometry){lifePlantRootGeometry=geometry;LIFE_PLANT_ROOT_CACHE.clear();}
 const key=`${i}:${salt}:${bank}`,cached=LIFE_PLANT_ROOT_CACHE.get(key);
 if(cached)return cached;
 const tree=lifeBanyanGeometry(w,h,banyan.scale);
   const cluster=Math.floor(i/5),local=i%5;
   const center=lifeRainHash(cluster,salt);
   const u=lifeClamp(center+(lifeRainHash(local+cluster*7,salt+2)-.5)*.13);
   const x=bank?w*u:w*(LIFE_COMPOSITION.plants.start+LIFE_COMPOSITION.plants.span*u);
   const top=bank?lifeRiverEdge(x,w,h,river.level)-unit*3:lifeLandscapeEdge(x,w,h);
   const y=bank?top-unit*lifeRainHash(i,salt+4)*3:top+Math.max(0,h-top)*(.15+.78*lifeRainHash(i,salt+4));
   const result={x,y,valid:top<h&&y<h-1&&(!bank||river.level>.002)&&(bank||Math.abs(x-tree.x)>tree.size*.10||Math.abs(y-tree.y)>tree.size*.035)};
   if(LIFE_PLANT_ROOT_CACHE.size<256)LIFE_PLANT_ROOT_CACHE.set(key,result);
   return result;
}
function renderLifePlants(hero:HTMLElement,elapsed:number){
 const state=LIFE_PLANT_STATES.get(hero);if(!state)return;
 const {ctx,width:w,height:h,values:v,palette:p,river,banyan,reduced}=state;
 if(elapsed<state.elapsed)state.clock=0;
 state.clock+=reduced?0:Math.max(0,Math.min(.12,(elapsed-state.elapsed)/1000));state.elapsed=elapsed;
 const t=state.clock,mobile=w<620,unit=Math.max(.5,Math.min(1.5,h/420));
 const wind=LIFE_WIND_STATES.get(hero)?.motion,push=reduced?0:(wind?.horizontal??0)*(wind?.strength??0);
 const root=(i:number,salt:number,bank:boolean)=>lifePlantRoot(i,salt,bank,w,h,unit,river,banyan);
 const leaf=(x:number,y:number,rx:number,ry:number,angle:number,color:string)=>{
   ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill();
 };
 const shadow=(x:number,y:number,size:number)=>{
   ctx.globalAlpha=p.shadowStrength*.25;
   leaf(x+(50-p.direction)/50*size*.65,y+unit*.5,size*.65,unit*.7,0,p.shadow);
   ctx.globalAlpha=1;
 };
 ctx.clearRect(0,0,w,h);ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
 if(v.height>.001){
   for(let i=0;i<lifeDetailCount(hero,mobile?9:19);i++){
     if(lifeRainHash(i,811)>=v.bushes)continue;
     const a=root(i,813,i%4===0);if(!a.valid)continue;
     const height=unit*(4+v.height*15)*(.65+.65*lifeRainHash(i,819));
     const bend=reduced?0:lifePlantSway(t,i,push,v.wind,height);
     shadow(a.x,a.y,height);
     ctx.strokeStyle=p.stem;ctx.lineWidth=unit*.65;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo(a.x+bend*.25,a.y-height*.4,a.x+bend,a.y-height*.8);ctx.stroke();
     for(let j=0;j<(mobile?6:10);j++){
       const k=i*13+j,angle=lifeRainHash(k,821)*Math.PI*2,r=lifeRainHash(k,823);
       const x=a.x+bend+Math.cos(angle)*height*.49*r,y=a.y-height*.52+Math.sin(angle)*height*.32*r;
       leaf(x,y,height*(.15+.12*lifeRainHash(k,827)),height*.16,angle,[p.deep,p.leaf,p.light][j%3]);
     }
   }
   for(let i=0;i<lifeDetailCount(hero,mobile?26:58);i++){
     if(lifeRainHash(i,829)>=v.plants)continue;
     const a=root(i,831,i%3===0);if(!a.valid)continue;
     const height=unit*(3+v.height*12)*(.65+.55*lifeRainHash(i,837));
     const bend=reduced?0:lifePlantSway(t,i*.73,push,v.wind,height);
     shadow(a.x,a.y,height*.5);
     ctx.strokeStyle=p.stem;ctx.lineWidth=unit*.65;
     ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo(a.x+bend*.22,a.y-height*.55,a.x+bend,a.y-height);ctx.stroke();
     for(let j=0;j<3;j++){
       const u=.36+j*.22,side=j%2===0?-1:1;
       const x=a.x+bend*u*u+side*height*.19,y=a.y-height*u;
       leaf(x,y,height*.25,height*.09,side*-.6,j%2===0?p.leaf:p.light);
       if(v.moisture>.4&&j===1){ctx.globalAlpha=v.moisture*p.ambient*.25;leaf(x,y-unit*.3,unit*.8,unit*.25,side*-.6,p.wet);ctx.globalAlpha=1;}
     }
   }
   if(v.size>.001)for(let i=0;i<lifeDetailCount(hero,mobile?52:112);i++){
     if(lifeRainHash(i,839)>=v.flowers)continue;
     const a=root(i,841,i%5===0);if(!a.valid)continue;
     const kind=i%4,height=unit*(2.5+v.height*8)*(.7+.55*lifeRainHash(i,847));
     const bend=reduced?0:lifePlantSway(t,i*.59,push,v.wind,height);
     const x=a.x+bend,y=a.y-height,open=lifeFlowerOpening(p.altitude,kind,v.bloom,v.rain);
     ctx.strokeStyle=p.stem;ctx.lineWidth=unit*.55;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo(a.x+bend*.18,a.y-height*.50,x,y);ctx.stroke();
     leaf(a.x+bend*.25-unit,a.y-height*.43,unit*1.5,unit*.55,-.7,p.leaf);
     if(open<.002)continue;
     const radius=unit*(.8+v.size*2.1)*(.65+.5*lifeRainHash(i,853));
     const petals=[5,6,4,5][kind],rotation=lifeRainHash(i,857)*Math.PI*2+(reduced?0:Math.sin(t*2+i)*v.wind*.12);
     for(let j=0;j<petals;j++){
       const angle=rotation+j*Math.PI*2/petals,spread=radius*(.18+.66*open);
       leaf(x+Math.cos(angle)*spread,y+Math.sin(angle)*spread,radius*(.42+.36*open),radius*(.27+.10*open),angle,p.petals[kind]);
     }
     leaf(x,y,radius*.28,radius*.28,0,p.centre);
   }
 }
 ctx.restore();
}
const LifePlantField=memo(function LifePlantField(){
 return <div className="life-celestial-layer" style={{zIndex:LIFE_SCENE_DEPTH.foreground}} aria-hidden="true"><canvas data-life-plants-v2 style={{display:"block",width:"100%",height:"100%"}}/></div>;
});


type LifeWildlifeOptions={custom:boolean;butterflies:number;bees:number;dragonflies:number;fireflies:number;glow:number;fish:number;speed:number;wind:number};
const LIFE_WILDLIFE_OPTIONS:LifeWildlifeOptions={custom:false,butterflies:.5,bees:.5,dragonflies:.5,fireflies:.5,glow:.78,fish:.5,speed:.5,wind:.65};
// Illustrative regional seasonal activity weights, not measured populations.
const LIFE_WILDLIFE_SEASONS:Record<LifeSkySeason,readonly number[]>={winter:[.20,.18,.18,.12],spring:[.94,.90,.50,.28],summer:[.46,.43,.23,.22],monsoon:[.55,.30,.95,.95],"post-monsoon":[.91,.82,.87,.64]};
function lifeWildlifeValues(from:LifeSkySeason,to:LifeSkySeason,blend:number,altitude:number,ambient:number,rain:number,storm:number,wind:number,flowers:number,water:number,options:LifeWildlifeOptions){
 const a=LIFE_WILDLIFE_SEASONS[from],b=LIFE_WILDLIFE_SEASONS[to];
 const profile=a.map((n,i)=>n+(b[i]-n)*lifeClamp(blend));
 const day=lifeSmooth((altitude+3)/15),night=(1-lifeSmooth((altitude+9)/9))*(1-.85*ambient);
 const shelter=(1-lifeSmooth((rain-.22)/.56))*(1-lifeSmooth(storm/.65))*(1-.65*lifeSmooth((wind-.40)/.60));
 return {butterflies:lifeClamp((options.custom?options.butterflies:profile[0])*day*shelter*flowers),bees:lifeClamp((options.custom?options.bees:profile[1])*day*shelter*flowers),dragonflies:lifeClamp((options.custom?options.dragonflies:profile[2])*day*shelter*water),fireflies:lifeClamp((options.custom?options.fireflies:profile[3])*night*shelter),glow:lifeClamp(options.custom?options.glow:.78)*(1-.75*ambient),fish:lifeClamp((options.custom?options.fish:.32+.34*water)*water*(1-.75*rain)*(1-.65*storm)),speed:lifeClamp(options.custom?options.speed:.5),wind:lifeClamp(options.custom?options.wind:.65)};
}
function lifeWildlifeFlight(phase:number){
 const p=((phase%1)+1)%1;
 return {travel:lifeSmooth(Math.min(1,p/.72)),hover:Math.sin(Math.PI*Math.min(1,p/.72)),wing:Math.abs(Math.sin(phase*Math.PI*18))};
}
type LifeWildlifeValues=ReturnType<typeof lifeWildlifeValues>;
type LifeWildlifePalette={wings:string[];body:string;bee:string;dragon:string;glow:string;water:string;ambient:number;altitude:number};
type LifeWildlifeState={canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D;width:number;height:number;values:LifeWildlifeValues;palette:LifeWildlifePalette;plants:LifePlantValues;river:LifeRiverValues;banyan:LifeBanyanValues;elapsed:number;clock:number;reduced:boolean};
const LIFE_WILDLIFE_STATES=new WeakMap<HTMLElement,LifeWildlifeState>();
function configureLifeWildlife(hero:HTMLElement,values:LifeWildlifeValues,plants:LifePlantValues,river:LifeRiverValues,banyan:LifeBanyanValues,palette:LifeWildlifePalette,elapsed:number){
 const canvas=hero.querySelector<HTMLCanvasElement>("[data-life-wildlife-v2]");
 if(!canvas){LIFE_WILDLIFE_STATES.delete(hero);return;}
 let state=LIFE_WILDLIFE_STATES.get(hero);
 if(!state||state.canvas!==canvas){
   const ctx=canvas.getContext("2d");if(!ctx)return;
   state={canvas,ctx,width:0,height:0,values,palette,plants,river,banyan,elapsed,clock:0,reduced:false};LIFE_WILDLIFE_STATES.set(hero,state);
 }
 state.values=values;state.palette=palette;state.plants=plants;state.river=river;state.banyan=banyan;
 state.reduced=lifeReducedMotion(hero);
 const width=Math.max(1,hero.clientWidth),height=Math.max(1,hero.clientHeight),dpr=lifeCanvasDpr(hero);
 const pw=Math.round(width*dpr),ph=Math.round(height*dpr);
 if(canvas.width!==pw||canvas.height!==ph||state.width!==width||state.height!==height){
   canvas.width=pw;canvas.height=ph;state.width=width;state.height=height;state.ctx.setTransform(pw/width,0,0,ph/height,0,0);
 }
}
function renderLifeWildlife(hero:HTMLElement,elapsed:number){
 const state=LIFE_WILDLIFE_STATES.get(hero);if(!state)return;
 const {ctx,width:w,height:h,values:v,palette:p,plants,river,banyan,reduced}=state;
 if(elapsed<state.elapsed)state.clock=0;
 state.clock+=reduced?0:Math.max(0,Math.min(.12,(elapsed-state.elapsed)/1000))*v.speed*2;state.elapsed=elapsed;
 const t=state.clock,mobile=w<620,unit=Math.max(.5,Math.min(1.5,h/420));
 const wind=LIFE_WIND_STATES.get(hero)?.motion,push=reduced?0:(wind?.horizontal??0)*(wind?.strength??0)*v.wind;
 ctx.clearRect(0,0,w,h);
 if(reduced)return;
 const ellipse=(x:number,y:number,rx:number,ry:number,angle:number,color:string)=>{
   ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill();
 };
 // Reuse precisely the same flower roots and stem motion as the plant renderer.
 const targets:{x:number;y:number}[]=[];
 const plantClock=LIFE_PLANT_STATES.get(hero)?.clock??Math.max(0,elapsed)/1000;
 const plantPush=(wind?.horizontal??0)*(wind?.strength??0);
 if(plants.size>.001&&plants.height>.001&&(v.butterflies>.001||v.bees>.001)){
   for(let i=0;i<lifeDetailCount(hero,mobile?52:112);i++){
     if(lifeRainHash(i,839)>=plants.flowers||lifeFlowerOpening(p.altitude,i%4,plants.bloom,plants.rain)<.15)continue;
     const a=lifePlantRoot(i,841,i%5===0,w,h,unit,river,banyan);if(!a.valid)continue;
     const height=unit*(2.5+plants.height*8)*(.7+.55*lifeRainHash(i,847));
     targets.push({x:a.x+lifePlantSway(plantClock,i*.59,plantPush,plants.wind,height),y:a.y-height});
   }
 }
 ctx.save();ctx.lineCap="round";
 const pollinators=(density:number,max:number,bee:boolean)=>{
   if(!targets.length||density<.001)return;
   for(let i=0;i<max;i++){
     const seed=i+(bee?40:0);
     if(lifeRainHash(seed,901)>density)continue;
     const phase=t*(bee?.17:.10)+lifeRainHash(seed,907)*9;
     const step=Math.floor(phase),f=lifeWildlifeFlight(phase);
     const a=targets[Math.floor(lifeRainHash(seed+step*31,911)*targets.length)%targets.length];
     const b=targets[Math.floor(lifeRainHash(seed+(step+1)*31,911)*targets.length)%targets.length];
     const wobble=Math.sin(t*(bee?8:4.7)+seed)*unit*(bee?1:3);
     const x=a.x+(b.x-a.x)*f.travel+wobble*f.hover+push*unit*8*f.hover;
     const y=a.y+(b.y-a.y)*f.travel-unit*(2+f.hover*(bee?7:17))+wobble*.45*f.hover;
     const wing=.20+.80*Math.abs(Math.sin(t*(bee?54:20)+seed));
     const radius=unit*(bee?1.15:2.2);
     ctx.globalAlpha=(.55+.45*p.ambient)*Math.min(1,density*4);
     if(bee){
       ellipse(x-radius*.45,y-radius*.8,radius*.75*wing,radius*.38,-.65,p.wings[1]);ellipse(x+radius*.45,y-radius*.8,radius*.75*wing,radius*.38,.65,p.wings[1]);
       ellipse(x,y,radius,radius*.60,0,p.bee);ellipse(x+radius*.14,y,radius*.23,radius*.58,0,p.body);
     }else{
       ellipse(x-radius*.8*wing,y-radius*.35,radius*wing,radius*.72,-.45,p.wings[i%p.wings.length]);ellipse(x+radius*.8*wing,y-radius*.35,radius*wing,radius*.72,.45,p.wings[i%p.wings.length]);
       ellipse(x-radius*.58*wing,y+radius*.45,radius*.62*wing,radius*.45,.3,p.wings[(i+2)%p.wings.length]);ellipse(x+radius*.58*wing,y+radius*.45,radius*.62*wing,radius*.45,-.3,p.wings[(i+2)%p.wings.length]);
       ellipse(x,y,radius*.18,radius*.92,0,p.body);
     }
   }
 };
 pollinators(v.butterflies,lifeDetailCount(hero,mobile?5:11),false);pollinators(v.bees,lifeDetailCount(hero,mobile?5:12),true);
 for(let i=0;i<lifeDetailCount(hero,mobile?4:9);i++){
   if(lifeRainHash(i,919)>v.dragonflies)continue;
   const phase=t*.85+lifeRainHash(i,929)*Math.PI*2;
   const x=w*(.12+.75*lifeRainHash(i,937)) + Math.sin(phase)*w*.065+push*unit*12;
   const y=lifeRiverEdge(x,w,h,river.level)-unit*(10+14*lifeRainHash(i,941)+7*Math.sin(phase*1.4));
   const wing=.35+.65*Math.abs(Math.sin(t*48+i));
   ctx.globalAlpha=(.5+.5*p.ambient)*Math.min(1,v.dragonflies*4);
   for(let j=0;j<4;j++){const side=j%2===0?-1:1;ellipse(x+side*unit*2.2*wing,y+(j<2?-1:1)*unit*.6,unit*2.5*wing,unit*.38,side*(j<2?-.35:.35),p.wings[1]);}
   ellipse(x,y,unit*.48,unit*2.6,.16*Math.sin(phase),p.dragon);
 }
 for(let i=0;i<lifeDetailCount(hero,mobile?12:28);i++){
   if(lifeRainHash(i,947)>v.fireflies)continue;
   const x=w*(LIFE_COMPOSITION.wildlife.fireflyStart+LIFE_COMPOSITION.wildlife.fireflySpan*lifeRainHash(i,953))+unit*(6*Math.sin(t*.7+i)+push*9);
   const top=Math.min(h,lifeLandscapeEdge(x,w,h)),y=top-unit*(8+38*lifeRainHash(i,967)+8*Math.sin(t*.9+i*1.3));
   const pulse=Math.pow(Math.max(0,Math.sin(t*(.75+lifeRainHash(i,971)*1.1)+i*2.17)),3);
   const strength=pulse*v.glow*Math.min(1,v.fireflies*4);
   if(strength<.01)continue;
   const r=unit*(3+5*v.glow);const glow=ctx.createRadialGradient(x,y,0,x,y,r);
   glow.addColorStop(0,p.glow);glow.addColorStop(1,"transparent");
   ctx.globalAlpha=strength*.65;ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,r*2,r*2);
   ctx.globalAlpha=strength;ellipse(x,y,unit*.65,unit*.65,0,p.glow);
 }
 if(river.level>.002&&v.fish>.001){
   ctx.save();ctx.beginPath();ctx.moveTo(0,lifeRiverEdge(0,w,h,river.level));
   for(let x=12;x<w;x+=12)ctx.lineTo(x,lifeRiverEdge(x,w,h,river.level));
   ctx.lineTo(w,lifeRiverEdge(w,w,h,river.level));ctx.lineTo(w,Math.min(h,lifeLandscapeEdge(w,w,h)));
   for(let x=w-12;x>0;x-=12)ctx.lineTo(x,Math.min(h,lifeLandscapeEdge(x,w,h)));
   ctx.lineTo(0,Math.min(h,lifeLandscapeEdge(0,w,h)));ctx.closePath();ctx.clip();
   ctx.strokeStyle=p.water;ctx.lineWidth=unit*.65;
   for(let i=0;i<lifeDetailCount(hero,mobile?3:6);i++){
     if(lifeRainHash(i,977)>v.fish)continue;
     const period=8+lifeRainHash(i,983)*13,age=(t+lifeRainHash(i,991)*period)%period;
     if(age>=1.8)continue;
     const x=w*(LIFE_COMPOSITION.wildlife.fishStart+LIFE_COMPOSITION.wildlife.fishSpan*lifeRainHash(i,997)),edge=lifeRiverEdge(x,w,h,river.level);
     const y=edge+(Math.min(h,lifeLandscapeEdge(x,w,h))-edge)*.43;
     const ripple=lifeWaterRipple(age,v.fish);
     ctx.globalAlpha=ripple.opacity*.48;ctx.beginPath();ctx.ellipse(x+age*river.speed*8,y,ripple.radius*unit,ripple.radius*.22*unit,0,0,Math.PI*2);ctx.stroke();
   }
   ctx.restore();
 }
 ctx.restore();
}
const LifeWildlifeField=memo(function LifeWildlifeField(){
 return <div className="life-celestial-layer" style={{zIndex:LIFE_SCENE_DEPTH.foreground}} aria-hidden="true"><canvas data-life-wildlife-v2 style={{display:"block",width:"100%",height:"100%"}}/></div>;
});

function paintLife(
  hero: HTMLElement,
  now: Date,
  mode: LifePreview,
  previewStart: number,
  anchor: number,
  locale: string,
  manualHour = 12,
  onMessage?: (index: number) => void,
  selectedDate = "",
  seasonChoice: LifeSeasonChoice = "spring",
  paused = false,
  cloudOptions:LifeCloudOptions=LIFE_CLOUD_OPTIONS,
  fogOptions:LifeFogOptions=LIFE_FOG_OPTIONS,
  weatherOptions:LifeWeatherOptions=LIFE_WEATHER_OPTIONS,
  windOptions:LifeWindOptions=LIFE_WIND_OPTIONS,
  birdOptions:LifeBirdOptions=LIFE_BIRD_OPTIONS,
  lightingOptions:LifeLightingOptions=LIFE_LIGHTING_OPTIONS,
  environmentOptions:LifeEnvironmentOptions=LIFE_ENVIRONMENT_OPTIONS,
  waterOptions:LifeWaterOptions=LIFE_WATER_OPTIONS,
  waterfallOptions:LifeWaterfallOptions=LIFE_WATERFALL_OPTIONS,
  riverOptions:LifeRiverOptions=LIFE_RIVER_OPTIONS,
  landscapeOptions:LifeLandscapeOptions=LIFE_LANDSCAPE_OPTIONS,
  banyanOptions:LifeBanyanOptions=LIFE_BANYAN_OPTIONS,
  plantOptions:LifePlantOptions=LIFE_PLANT_OPTIONS,
  wildlifeOptions:LifeWildlifeOptions=LIFE_WILDLIFE_OPTIONS,
) {
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const smooth = (v: number) => { const a = clamp(v); return a * a * (3 - 2 * a); };
  const mix = (a: readonly number[], b: readonly number[], f: number) =>
    "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(",") + ")";
  const sceneTime = new Date(lifePreviewTime(now.getTime(),mode,previewStart,anchor,manualHour,selectedDate,seasonChoice));
  const sceneDate = new Date(sceneTime.getTime()+LIFE_OBSERVER.utcOffsetHours*3600000);
  const astro = lifeAstronomy(sceneTime);
  const atmosphere = lifeAtmosphere(astro.sun.altitude,astro.sun.hourAngle,astro.moon.altitude,(1-astro.phaseCos)/2,sceneTime,LIFE_ENGINE_CONFIG.showEnvironment?environmentOptions:LIFE_ENVIRONMENT_OPTIONS);
  const light = atmosphere.light;
  const night = 1-light;
  const sunAltitude = astro.sun.altitude;
  const moonAltitude = astro.moon.altitude;
  // Layer isolation changes rendering only, not the shared environmental state.
  const weatherActive=LIFE_ENGINE_CONFIG.showWeather;
  const weather=weatherActive?(weatherOptions.custom?lifeCustomWeather(weatherOptions):lifeAutoWeather(sceneTime.getTime(),atmosphere.season.cloud,atmosphere.season.humidity,atmosphere.season.wind)):{rain:0,storm:0,wind:atmosphere.season.wind,visibility:1,cloud:atmosphere.season.cloud};
  const windModel=windOptions.custom?windOptions:lifeAutoWind(atmosphere.season,sceneTime.getTime(),weather.storm);
  const layerFactor=(custom:boolean,value:number)=>windOptions.custom||!custom?1:lifeClamp(value);
  const elapsed=now.getTime()-previewStart;
  if(LIFE_ENGINE_CONFIG.showWind){
    configureLifeWind(hero,{options:windModel,cloud:layerFactor(cloudOptions.custom,cloudOptions.wind),fog:layerFactor(fogOptions.custom,fogOptions.wind),rain:layerFactor(weatherOptions.custom,weatherOptions.wind)},elapsed);
    renderLifeWind(hero,elapsed);
  }
  const windStrength=LIFE_WIND_STATES.get(hero)?.motion.strength??atmosphere.season.wind;
  const weatherDarkness=lifeClamp(weather.rain*.62+weather.storm*.16+(1-weather.visibility)*.22);
  const cloudWeather:LifeCloudWeather=cloudOptions.custom?{...cloudOptions,mist:atmosphere.season.mist}:{coverage:weather.cloud,wind:weatherActive?Math.max(atmosphere.season.wind,weather.wind):atmosphere.season.wind,altitude:0,opacity:1,mist:atmosphere.season.mist};
  const effectiveCloud=lifeClamp(Math.max(cloudWeather.coverage*cloudWeather.opacity,weather.rain*.92));
  const solarHumidity=smooth((effectiveCloud-.25)/.70);
  const sunOpacity = smooth((sunAltitude+1.1)/1.8)*(1-.48*solarHumidity)*(1-.85*weatherDarkness);
  // Art-directed atmospheric scattering: use the actual solar hour angle
  // to distinguish rising and setting, with a continuous transition at noon.
  // Morning/evening aerosol differences are illustrative, not weather data.
  const solarEvening = smooth((astro.sun.hourAngle+60)/120);
  const solarClear = smooth((sunAltitude-8)/42);
  const solarGold = smooth((sunAltitude+1)/30);
  const solarColor = (rise: readonly number[], set: readonly number[], morning: readonly number[], afternoon: readonly number[], high: readonly number[]) => {
    const low = rise.map((v,i)=>v+(set[i]-v)*solarEvening);
    const mid = morning.map((v,i)=>v+(afternoon[i]-v)*solarEvening);
    return mix(low.map((v,i)=>v+(mid[i]-v)*solarGold), high, solarClear);
  };
  const solarTwilight = smooth((sunAltitude+8)/7)*(1-smooth((sunAltitude-6)/28));
  const lunarLight = lifeLunarLighting(moonAltitude,(1-astro.phaseCos)/2,light,effectiveCloud);
  // East-to-west semi-ellipse, with independent hour-angle clocks.
  // The terrain only determines the two horizon endpoints, never the arc.
  const rad = Math.PI / 180;
  const sunPosition=lifeSolarPosition(astro.sun.hourAngle,astro.sun.declination,LIFE_OBSERVER.latitude);
  const moonPosition=lifeLunarPosition(astro.moon.hourAngle,astro.moon.declination,LIFE_OBSERVER.latitude);
  const phaseCos = astro.phaseCos;
  const phasePath = lifeLunarPhasePath(phaseCos);
  const moonPhase = hero.querySelector(".life-moon-phase");
  moonPhase?.setAttribute("d",phasePath);
  // Use local horizontal tangent coordinates for the bright limb angle,
  // including the Sun when below the horizon, rather than screen clipping.
  const horizontalVector = (body: typeof astro.sun) => {
    const p=LIFE_OBSERVER.latitude*rad, d=body.declination*rad, H=body.hourAngle*rad;
    return [-Math.cos(d)*Math.sin(H),Math.sin(d)*Math.cos(p)-Math.cos(d)*Math.cos(H)*Math.sin(p),Math.sin(body.altitude*rad)];
  };
  const [se,sn,su]=horizontalVector(astro.sun), [me,mn]=horizontalVector(astro.moon);
  const az=Math.atan2(me,mn), alt=astro.moon.altitude*rad;
  const right=-se*Math.cos(az)+sn*Math.sin(az);
  const up=-se*Math.sin(alt)*Math.sin(az)-sn*Math.sin(alt)*Math.cos(az)+su*Math.cos(alt);
  const tilt=Math.atan2(-up,right)/rad;
  moonPhase?.setAttribute("transform","rotate("+tilt+")");
  const season=atmosphere.season;
  const seasonWarmth=lifeClampSigned((season.temperature-.5)*1.5-season.humidity*.40);
  const lighting=lifeLightingValues(sunAltitude,atmosphere.moonlight,light,atmosphere.twilight,effectiveCloud,weatherDarkness,seasonWarmth,sunPosition.x,moonPosition.x,LIFE_WIND_STATES.get(hero)?.motion.cloud[1]??elapsed/1000,LIFE_ENGINE_CONFIG.showLighting?lightingOptions:LIFE_LIGHTING_OPTIONS);
  const surface=(dark:LifeRGB,day:LifeRGB,warmth:number,lunar:number)=>LIFE_ENGINE_CONFIG.showLighting
    ?lifeRgb(lifeLightColor(lifeBlend(lifeBlend(lifeBlend(dark,day,lighting.ambient),atmosphere.warm,lifeClamp(lighting.warm*warmth)),[115,144,172],lifeClamp(lighting.moon*lunar)),lighting.temperature,.70+.30*lighting.ambientScale))
    :atmosphere.surface(dark,day,warmth,lunar);
  const solarReflection=lifeSmooth((sunAltitude+1)/7)*(.18*lighting.sun+.22*lighting.warm);
  const lunarReflection=lifeSmooth((moonAltitude+1)/7)*.39*lighting.moon;
  const reflectSun=solarReflection>=lunarReflection;
  const water=lifeWaterValues(season.water,season.flow,windStrength,weather.rain,lighting.ambient,solarReflection,lunarReflection,LIFE_ENGINE_CONFIG.showWaterPhysics?waterOptions:LIFE_WATER_OPTIONS);
  const waterfall=lifeWaterfallValues(water,waterfallOptions);
  const river=lifeRiverValues(water,waterfall,riverOptions);
  const landscape=lifeLandscapeValues(season.grass,season.moisture,season.green,weather.rain,landscapeOptions);
  const banyan=lifeBanyanValues(season.leaves,season.green,season.moisture,weather.rain,lighting.shadow,banyanOptions);
  const plants=lifePlantValues(season.bloom,season.grass,season.green,landscape.moisture,weather.rain,plantOptions);
  const wildlife=lifeWildlifeValues(season.skyFrom,season.skyTo,season.skyBlend,sunAltitude,lighting.ambient,weather.rain,weather.storm,windStrength,plants.flowers*plants.bloom*(plants.size>.001&&plants.height>.001?1:0),river.level,wildlifeOptions);
  const autoFog=lifeClamp((lifeFogDensity(lifeClamp(season.mist*(.72+.40*season.humidity)),effectiveCloud,sunAltitude,astro.sun.hourAngle)+weather.rain*.23)*(1-.32*windStrength));
  const fogWeather:LifeFogWeather=fogOptions.custom?fogOptions:{density:autoFog,altitude:0,wind:season.wind*.72,visibility:Math.min(lifeFogVisibility(autoFog,1),weather.visibility),opacity:1};
  const mountainFog=LIFE_ENGINE_CONFIG.showFog&&hero.dataset.lifeLayer==="all"?fogWeather.density*fogWeather.opacity:0;
  const fogAttenuation=1-mountainFog*(.10+.36*(1-fogWeather.visibility));
  const mountainWeights=lifeMountainWeights(season.skyFrom,season.skyTo,season.skyBlend);
  const cliff=lifeCliffGeometry(Math.max(1,hero.clientWidth),Math.max(1,hero.clientHeight),river.level,mountainWeights);
  const mountainReadout=hero.querySelector(".life-tester-mountains");
  const mountainText=season.skyFrom===season.skyTo?`Mountain artwork: ${season.skyFrom}`:`Mountain artwork: ${season.skyFrom} ${Math.round((1-season.skyBlend)*100)}% · ${season.skyTo} ${Math.round(season.skyBlend*100)}%`;
  if(mountainReadout&&mountainReadout.textContent!==mountainText)mountainReadout.textContent=mountainText;
  const foliage=(dry:LifeRGB,wet:LifeRGB)=>lifeBlend(dry,wet,season.green);
  const nature=lifeNatureActivity(sunAltitude,astro.sun.hourAngle);
  const birdSeason=season.birds;
  const birdActivity=lifeBirdActivity(sunAltitude,weather.rain,weather.storm,birdOptions.custom?1:birdSeason,windStrength);
  const activeBirdOptions=birdOptions.custom?birdOptions:{...LIFE_BIRD_OPTIONS,count:Math.round(6+10*birdSeason),frequency:.55+.42*birdSeason};
  const cloudStorm=smooth((cloudWeather.coverage-.45)/.50);
  const cloudLighting=cloudOptions.custom?cloudOptions.lighting:"auto";
  const cloudDay=cloudLighting==="day"?1:cloudLighting==="twilight"?.50:cloudLighting==="night"?0:lighting.ambient;
  const cloudWarm=cloudLighting==="twilight"?.85:cloudLighting==="auto"?lighting.warm:0;
  const cloudMoon=cloudLighting==="night"?.60:cloudLighting==="auto"?lighting.moon:0;
  const cloudTint=(day:LifeRGB,storm:LifeRGB,dark:LifeRGB,warmth:number,lunar:number)=>
    lifeRgb(lifeLightColor(lifeBlend(lifeBlend(lifeBlend(dark,lifeBlend(day,storm,cloudStorm),cloudDay),atmosphere.warm,cloudWarm*warmth),[137,158,188],cloudMoon*lunar),cloudLighting==="auto"?lighting.temperature:0,cloudLighting==="auto"?.70+.30*lighting.ambientScale:1));
  const weatherSky=atmosphere.sky.map(color=>lifeLightColor(lifeBlend(color,lifeBlend([17,27,43],[91,111,132],light),weatherDarkness*.76),lighting.temperature,.72+.28*lighting.ambientScale));
  const textPalette=lifeTextPalette(weatherSky[1]);
  const horizonGlow=lifeClamp(atmosphere.horizonGlow*lighting.scattering*lighting.sunScale*(1-.85*weatherDarkness));
  const horizonColor=lifeLightColor(atmosphere.horizonColor,lighting.temperature,1);
  const lightReadout=hero.querySelector(".life-tester-lighting");
  const lightReadoutText=`Ambient ${Math.round(lighting.ambient*100)}% · Sun ${Math.round(lighting.sun*100)}% · Moon ${Math.round(lighting.moon*100)}%`;
  if(lightReadout&&lightReadout.textContent!==lightReadoutText)lightReadout.textContent=lightReadoutText;
  const environmentReadout=hero.querySelector(".life-tester-environment");
  const environmentText=`Greenery ${Math.round(season.green*100)}% · Moisture ${Math.round(season.moisture*100)}% · Water ${Math.round(season.water*100)}% · Heat ${Math.round(season.temperature*100)}%`;
  if(environmentReadout&&environmentReadout.textContent!==environmentText)environmentReadout.textContent=environmentText;
  const waterReadout=hero.querySelector(".life-tester-water");
  const waterText=`Level ${Math.round(water.depth*100)}% · Flow ${Math.round(water.speed*100)}% · Waves ${Math.round(water.waves*100)}%`;
  if(waterReadout&&waterReadout.textContent!==waterText)waterReadout.textContent=waterText;
  const waterfallReadout=hero.querySelector(".life-tester-waterfall");
  const waterfallText=`Intensity ${Math.round(waterfall.intensity*100)}% · Width ${Math.round(waterfall.width*100)}% · Spray ${Math.round(waterfall.spray*100)}%`;
  if(waterfallReadout&&waterfallReadout.textContent!==waterfallText)waterfallReadout.textContent=waterfallText;
  const riverReadout=hero.querySelector(".life-tester-river");
  const riverText=`Level ${Math.round(river.level*100)}% · Current ${Math.round(river.speed*100)}% · Clarity ${Math.round(river.clarity*100)}%`;
  if(riverReadout&&riverReadout.textContent!==riverText)riverReadout.textContent=riverText;
  const landscapeReadout=hero.querySelector(".life-tester-landscape");
  const landscapeText=`Grass ${Math.round(landscape.density*100)}% · Height ${Math.round(landscape.height*100)}% · Moisture ${Math.round(landscape.moisture*100)}%`;
  if(landscapeReadout&&landscapeReadout.textContent!==landscapeText)landscapeReadout.textContent=landscapeText;
  const banyanReadout=hero.querySelector(".life-tester-banyan");
  const banyanText=`Foliage ${Math.round(banyan.density*100)}% · Roots ${Math.round(banyan.roots*100)}% · Moisture ${Math.round(banyan.moisture*100)}%`;
  if(banyanReadout&&banyanReadout.textContent!==banyanText)banyanReadout.textContent=banyanText;
  const plantReadout=hero.querySelector(".life-tester-plants");
  const plantText=`Flowers ${Math.round(plants.flowers*100)}% · Bloom ${Math.round(plants.bloom*100)}% · Plants ${Math.round(plants.plants*100)}%`;
  if(plantReadout&&plantReadout.textContent!==plantText)plantReadout.textContent=plantText;
  const wildlifeReadout=hero.querySelector(".life-tester-wildlife");
  const wildlifeText=`Butterflies ${Math.round(wildlife.butterflies*100)}% · Bees ${Math.round(wildlife.bees*100)}% · Dragonflies ${Math.round(wildlife.dragonflies*100)}% · Fireflies ${Math.round(wildlife.fireflies*100)}% · Fish ${Math.round(wildlife.fish*100)}%`;
  if(wildlifeReadout&&wildlifeReadout.textContent!==wildlifeText)wildlifeReadout.textContent=wildlifeText;
  const composition=lifeSceneLayout(Math.max(1,hero.clientWidth),Math.max(1,hero.clientHeight));
  const vars: Record<string, string> = {
    "--life-cliff-top":cliff.y.toFixed(2)+"px",
    "--life-cliff-width":cliff.width.toFixed(2)+"px",
    "--life-cliff-height":cliff.height.toFixed(2)+"px",
    "--life-composition-mountain-top":composition.mountainTop.toFixed(2)+"px",
    "--life-composition-mountain-height":composition.mountainHeight.toFixed(2)+"px",
    "--life-plants-density":plants.plants.toFixed(3),
    "--life-plants-bloom":plants.bloom.toFixed(3),
    "--life-plants-moisture":plants.moisture.toFixed(3),
    "--life-banyan-density":banyan.density.toFixed(3),
    "--life-banyan-moisture":banyan.moisture.toFixed(3),
    "--life-banyan-scale":banyan.scale.toFixed(3),
    "--life-landscape-density":landscape.density.toFixed(3),
    "--life-landscape-height":landscape.height.toFixed(3),
    "--life-landscape-moisture":landscape.moisture.toFixed(3),
    "--life-landscape-bank":landscape.bank.toFixed(3),
    "--life-river-level":river.level.toFixed(3),
    "--life-river-speed":river.speed.toFixed(3),
    "--life-river-ripples":river.ripples.toFixed(3),
    "--life-river-clarity":river.clarity.toFixed(3),
    "--life-river-reflectivity":river.reflection.toFixed(3),
    "--life-river-turbulence":river.turbulence.toFixed(3),
    "--life-river-foam":river.foam.toFixed(3),
    "--life-waterfall-intensity":waterfall.intensity.toFixed(3),
    "--life-waterfall-width":waterfall.width.toFixed(3),
    "--life-waterfall-foam":waterfall.foam.toFixed(3),
    "--life-waterfall-spray":waterfall.spray.toFixed(3),
    "--life-waterfall-mist":waterfall.mist.toFixed(3),
    "--life-water-level":water.depth.toFixed(3),
    "--life-water-flow":water.speed.toFixed(3),
    "--life-water-waves":water.waves.toFixed(3),
    "--life-water-turbulence":water.turbulence.toFixed(3),
    "--life-water-reflectivity":water.reflection.toFixed(3),
    "--life-water-transparency":water.transparency.toFixed(3),
    "--life-water-spray":water.spray.toFixed(3),
    "--life-season-green":season.green.toFixed(3),
    "--life-season-moisture":season.moisture.toFixed(3),
    "--life-season-water":season.water.toFixed(3),
    "--life-season-temperature":season.temperature.toFixed(3),
    "--life-season-humidity":season.humidity.toFixed(3),
    "--life-season-dryness":season.dryness.toFixed(3),
    "--life-season-grass":season.grass.toFixed(3),
    "--life-season-leaves":season.leaves.toFixed(3),
    "--life-season-flow":season.flow.toFixed(3),
    "--life-season-bloom":season.bloom.toFixed(3),
    "--life-lighting-ambient":lighting.ambient.toFixed(3),
    "--life-lighting-sun":lighting.sun.toFixed(3),
    "--life-lighting-moon":lighting.moon.toFixed(3),
    "--life-lighting-shadow":lighting.shadow.toFixed(3),
    "--life-lighting-direction":lighting.direction.toFixed(2)+"%",
    "--life-lighting-temperature":lighting.temperature.toFixed(3),
    "--life-lighting-cloud-shadow":lighting.cloudShadow.toFixed(3),
    "--life-fog-v2-color":surface([47,64,88],[219,231,233],.85,.85),
    "--life-cloud-v2-light":cloudTint([255,254,250],[162,177,193],[28,40,60],.78,.52),
    "--life-cloud-v2-shadow":cloudTint([169,192,210],[75,91,111],[14,23,40],.28,.24),
    ...Object.fromEntries(weatherSky.map((color,i)=>["--life-sky-"+i,lifeRgb(color)])),
    "--life-sky": lifeRgb(weatherSky[0]),
    "--life-horizon": lifeRgb(weatherSky[LIFE_SKY_STOPS-1]),
    "--life-atmosphere-glow": lifeRgb(horizonColor),
    "--life-atmosphere-glow-x": atmosphere.horizonX.toFixed(2)+"%",
    "--life-atmosphere-glow-opacity": horizonGlow.toFixed(4),
    "--life-sky-glow": "rgba("+horizonColor.map(v=>Math.round(Math.max(0,Math.min(255,v)))).join(",")+","+horizonGlow.toFixed(4)+")",
    "--life-far": surface([29,43,63],[145,173,181],.20,.20),
    ...Object.fromEntries(LIFE_MOUNTAIN_SEASONS.map((name,i)=>["--life-mountain-season-"+name,mountainWeights[i].toFixed(4)])),
    "--life-mountain-image-light": lighting.exposure.toFixed(3),
    "--life-mountain-image-contrast": ((1.02+.10*light-.04*season.cloud*light)*fogAttenuation).toFixed(3),
    "--life-mountain-image-saturation": ((.72+.28*lighting.ambient)*(1-.16*mountainFog)).toFixed(3),
    "--life-mountain-image-warmth": lifeClamp(.16*lighting.warm+.09*Math.max(0,lighting.temperature)).toFixed(3),
    "--life-mountain-image-hue": (-3*lighting.warm-3*lighting.temperature).toFixed(2)+"deg",
    "--life-mountain-distant": surface([28,42,63],[118,158,182],.22,.22),
    "--life-mountain-haze": surface([40,55,75],[183,209,217],.20,.24),
    "--life-mountain-slope": surface([24,45,46],foliage([153,139,85],[78,143,86]),.17,.15),
    "--life-mountain-forest": surface([15,30,36],foliage([92,100,57],[32,91,53]),.10,.12),
    "--life-near": surface([23,42,49],[105,146,130],.12,.13),
    "--life-water": surface([17,32,52],lifeBlend([119,178,185],[105,143,139],water.depth),.25,.22),
    "--life-water-deep": surface([9,20,36],[48,114,134],.09,.15),
    "--life-water-far": surface([24,40,61],[148,190,198],.28,.24),
    "--life-water-shallow": surface([19,37,51],[108,166,156],.19,.24),
    "--life-water-near": surface([7,17,30],[33,91,112],.07,.12),
    "--life-bank-earth": surface([25,37,39],lifeBlend([158,132,90],[86,105,79],season.moisture),.17,.12),
    "--life-river-land-reflection": String((.34+.24*lighting.ambient+.13*lighting.moon)*water.reflection),
    "--life-water-glint": surface([55,76,108],[224,244,242],.40,.62),
    "--life-falls-core": surface([75,102,129],[250,253,247],.20,.55),
    "--life-falls-light": surface([52,80,109],[210,240,240],.18,.48),
    "--life-falls-shadow": surface([25,48,72],[102,161,180],.12,.26),
    "--life-rock-light": surface([39,55,77],[190,203,192],.31,.33),
    "--life-rock-shadow": surface([19,31,47],[84,116,116],.07,.10),
    "--life-ground": surface([22,38,43],foliage([169,147,85],[98,159,83]),.10,.12),
    "--life-grass-light": surface([38,56,56],lifeBlend([189,169,98],[142,193,92],season.grass),.14,.20),
    "--life-grass-deep": surface([13,28,32],lifeBlend([108,112,60],[38,100,47],season.grass),.08,.13),
    "--life-stone-light": surface([49,61,76],[178,182,161],.20,.28),
    "--life-leaf": surface([18,37,40],foliage([131,134,69],[55,142,74]),.08,.12),
    "--life-leaf-light": surface([27,49,54],foliage([166,155,91],[102,172,91]),.13,.18),
    "--life-bark": surface([37,36,39],[119,91,64],.13,.12),
    "--life-cloud": surface([101,122,153],[255,252,242],.42,.28),
    "--life-cloud-opacity": String(lifeClamp((.25+.65*season.cloud)*(.42+.58*light)+atmosphere.moonlight*.10)),
    "--life-cloud-shadow": surface([47,63,87],[155,180,201],.25,.32),
    "--life-mist-color": surface([69,91,116],[224,234,228],.27,.42),
    "--life-mist-opacity": String(lifeClamp(lifeMistStrength(sunAltitude,astro.sun.hourAngle,atmosphere.moonlight)*(.45+season.mist*1.35))),
    "--life-moon-sky-opacity": String(lifeClamp(lighting.moon*.20*lunarLight.opacity*lighting.scattering)),
    "--life-reflection-color": lifeRgb(lifeLightColor(lifeBlend([192,214,239],lifeBlend([236,249,255],atmosphere.warm,lighting.warm),lighting.ambient),lighting.temperature,1)),
    "--life-reflection-x": ((reflectSun?sunPosition.x:moonPosition.x)*12).toFixed(2),
    "--life-reflection-opacity": Math.max(water.solar,water.lunar).toFixed(4),
    "--life-rock-east-opacity": String(.12+.60*lighting.shadow*(1-lighting.direction/100)),
    "--life-rock-west-opacity": String(.12+.60*lighting.shadow*lighting.direction/100),
    "--life-tree-light": String(lifeClamp(.36+.64*lighting.ambient+.13*lighting.moon)),
    "--life-tree-foliage-deep": surface([29,61,48],foliage([97,107,48],[39,99,43]),.09,.13),
    "--life-tree-foliage-mid": surface([43,79,61],foliage([145,137,62],[75,147,61]),.12,.15),
    "--life-tree-foliage-light": surface([63,98,75],foliage([183,166,87],[139,190,94]),.19,.18),
    "--life-tree-foliage-shadow": surface([18,38,33],foliage([69,78,38],[29,70,35]),.06,.09),
    "--life-tree-root-tone": surface([53,45,39],[122,88,53],.10,.10),
    "--life-tree-window": lifeRgb(lifeBlend([255,222,141],[157,154,136],lifeSmooth((sunAltitude+6)/15))),
    "--life-tree-lamp-opacity": String(1-lifeSmooth((sunAltitude+6)/15)),
    "--life-bird-color": surface([30,43,56],[52,79,88],.12,.12),
    "--life-bird-opacity": String(nature.birds*(1-.35*season.cloud)),
    "--life-wind-strength": windStrength.toFixed(3),
    "--life-flower-opacity": String(lighting.ambient*season.bloom),
    "--life-flow-duration": (2.1-water.speed*1.35).toFixed(2),
    "--life-falls-opacity": String(water.speed),
    "--life-light": String(light),
    "--life-night": String(night),
    "--life-sun-opacity": String(lifeClamp(sunOpacity*lighting.sunScale)),
    "--life-moon-opacity": String(lifeClamp(lunarLight.opacity*(1-.84*weatherDarkness)*lighting.moonScale)),
    "--life-moon-glow": String(lifeClamp(lunarLight.glow*lighting.moonScale*lighting.scattering*(1-.72*weatherDarkness))),
    "--life-earthshine": String(lunarLight.earthshine),
    "--life-moon-scale": String(lunarLight.scale),
    "--life-moon-highland": lifeRgb(lifeBlend([228,233,234],[240,226,196],lunarLight.warmth*.42)),
    "--life-moon-edge": lifeRgb(lifeBlend([156,168,176],[175,157,131],lunarLight.warmth*.38)),
    "--life-star-opacity": String(lifeStarVisibility(sunAltitude,atmosphere.moonlight,effectiveCloud)*(1-weatherDarkness)),
    "--life-star-rotation": ((sceneTime.getTime()/86164090%1+1)%1*360).toFixed(4)+"deg",
    "--life-sun-core": solarColor([255,230,178], [255,186,113], [255,252,236], [255,249,225], [255,255,252]),
    "--life-sun-body": solarColor([255,252,234], [255,249,226], [255,254,244], [255,252,238], [255,255,252]),
    "--life-sun-limb": solarColor([255,247,215], [255,242,202], [255,250,229], [255,247,218], [255,253,241]),
    "--life-sun-rim": solarColor([255,240,190], [255,234,175], [255,246,211], [255,241,197], [255,250,226]),
    "--life-sun-halo": solarColor([255,241,199], [255,235,189], [255,248,218], [255,243,205], [255,253,235]),
    "--life-sun-bloom-color": solarColor([255,251,230], [255,247,220], [255,254,240], [255,251,233], [255,255,249]),
    "--life-sun-halo-opacity": String(lifeClamp((.32+.30*solarTwilight+.10*solarClear)*(1-.35*solarHumidity)*lighting.scattering)),
    "--life-sun-bloom-opacity": String(.72+.18*solarClear),
    "--life-solar-sky-opacity": String(lifeClamp((.045+.16*solarTwilight+.045*solarClear)*sunOpacity*lighting.sunScale*lighting.scattering)),
    "--life-sun-scale": String(1+.12*(1-smooth(sunAltitude/24))),
    "--life-sun-x": sunPosition.x + "%",
    "--life-sun-y": sunPosition.y + "%",
    "--life-moon-x": moonPosition.x + "%",
    "--life-moon-y": moonPosition.y + "%",
    "--text-color": textPalette,
    "--muted-color": textPalette,
    "--life-eyebrow": textPalette,
  };
  for (const [key,value] of Object.entries(vars)) if(hero.style.getPropertyValue(key)!==value)hero.style.setProperty(key,value);
  if(hero.dataset.lifeSeason!==season.name)hero.dataset.lifeSeason=season.name;
  const starsVisible=Number(vars["--life-star-opacity"])>.001?"true":"false";
  if(hero.dataset.lifeStars!==starsVisible)hero.dataset.lifeStars=starsVisible;
  const reflection=hero.querySelector("#life-water-reflection");
  reflection?.setAttribute("cx",vars["--life-reflection-x"]);
  hero.querySelector(".life-river-shimmer")?.setAttribute("transform",`translate(${Number(vars["--life-reflection-x"])} 0)`);
  const meteorDay=(Date.UTC(2000,sceneDate.getUTCMonth(),sceneDate.getUTCDate())-Date.UTC(2000,0,1))/86400000;
  const meteorExposure=lifeMeteorVisibility(sunAltitude,atmosphere.moonlight,effectiveCloud)*(1-weatherDarkness);
  configureLifeClouds(hero,cloudWeather,cloudDay>.12?sunPosition.x:moonPosition.x);
  renderLifeClouds(hero,now.getTime()-previewStart);
  configureLifeFog(hero,fogWeather);
  renderLifeFog(hero,now.getTime()-previewStart);
  configureLifeRain(hero,weather,lighting.ambient);
  renderLifeRain(hero,now.getTime()-previewStart);
  configureLifeBirds(hero,activeBirdOptions,birdActivity,elapsed);
  renderLifeBirds(hero,elapsed);
  configureLifeWater(hero,water,{deep:vars["--life-water-deep"],shallow:vars["--life-water-shallow"],sky:vars["--life-horizon"],land:vars["--life-mountain-distant"],glint:vars["--life-water-glint"],reflection:vars["--life-reflection-color"],sunX:sunPosition.x,moonX:moonPosition.x});
  renderLifeWater(hero,elapsed);
  configureLifeWaterfall(hero,waterfall,cliff,{core:vars["--life-falls-core"],light:vars["--life-falls-light"],shadow:vars["--life-falls-shadow"],mist:vars["--life-fog-v2-color"]},elapsed);
  renderLifeWaterfall(hero,elapsed);
  configureLifeRiver(hero,river,waterfall,cliff,{shallow:surface([20,33,45],lifeBlend([126,115,78],[108,174,173],river.clarity),.22,.24),deep:surface([8,19,32],lifeBlend([79,75,56],[28,94,115],river.clarity),.10,.16),bank:vars["--life-bank-earth"],land:vars["--life-mountain-forest"],sky:vars["--life-horizon"],glint:vars["--life-water-glint"],foam:vars["--life-falls-core"],solar:vars["--life-reflection-color"],lunar:lifeRgb([192,214,239]),sunX:sunPosition.x,moonX:moonPosition.x,sun:solarReflection,moon:lunarReflection},elapsed);
  renderLifeRiver(hero,elapsed);
  configureLifeLandscape(hero,landscape,river,{soil:surface([29,36,39],lifeBlend([174,145,91],[91,106,61],landscape.moisture),.12,.13),soilDeep:surface([17,25,31],lifeBlend([114,89,53],[48,66,40],landscape.moisture),.08,.10),grass:surface([23,42,40],lifeBlend([167,146,77],[82,151,65],landscape.color),.10,.16),grassLight:surface([38,55,53],lifeBlend([206,185,111],[155,201,100],landscape.color),.14,.20),grassDeep:surface([13,28,32],lifeBlend([108,99,53],[37,94,42],landscape.color),.08,.13),stone:vars["--life-stone-light"],stoneDark:vars["--life-rock-shadow"],wet:vars["--life-water-glint"],shadow:lighting.shadow,direction:lighting.direction},elapsed);
  renderLifeLandscape(hero,elapsed);
  configureLifeBanyan(hero,banyan,{bark:surface([35,33,35],lifeBlend([139,106,72],[75,65,48],banyan.moisture),.12,.12),barkLight:surface([51,48,48],lifeBlend([187,150,103],[114,96,70],banyan.moisture),.18,.15),barkDark:surface([17,22,26],lifeBlend([79,57,41],[40,39,31],banyan.moisture),.07,.09),root:vars["--life-tree-root-tone"],deep:surface([18,37,36],lifeBlend([103,105,52],[30,80,43],banyan.color),.08,.12),mid:surface([28,53,47],lifeBlend([147,140,66],[63,125,58],banyan.color),.11,.15),light:surface([48,74,63],lifeBlend([188,165,90],[123,175,79],banyan.color),.18,.19),shadow:vars["--life-rock-shadow"],direction:lighting.direction,gloss:vars["--life-water-glint"],ambient:lighting.ambient},elapsed);
  renderLifeBanyan(hero,elapsed);
  configureLifePlants(hero,plants,river,banyan,{stem:surface([19,32,30],lifeBlend([115,99,55],[48,102,48],plants.green),.09,.12),deep:surface([14,29,32],lifeBlend([100,91,53],[30,83,39],plants.green),.07,.13),leaf:surface([26,46,41],lifeBlend([147,133,71],[72,139,60],plants.green),.12,.15),light:surface([42,63,49],lifeBlend([181,163,92],[135,185,90],plants.green),.16,.18),petals:[surface([85,79,55],[250,213,91],.16,.23),surface([79,93,108],[245,241,225],.16,.30),surface([79,55,75],[232,150,184],.16,.25),surface([61,49,88],[173,128,215],.14,.25)],centre:surface([65,51,36],[208,143,56],.13,.15),wet:vars["--life-water-glint"],shadow:vars["--life-rock-shadow"],direction:lighting.direction,shadowStrength:lighting.shadow,ambient:lighting.ambient,altitude:sunAltitude},elapsed);
  renderLifePlants(hero,elapsed);
  configureLifeWildlife(hero,wildlife,plants,river,banyan,{wings:[surface([80,59,36],[239,170,61],.15,.21),surface([83,97,110],[241,244,230],.15,.25),surface([78,46,67],[210,116,165],.12,.20),surface([55,63,91],[145,153,225],.12,.22)],body:surface([16,22,29],[65,48,34],.08,.08),bee:surface([82,64,38],[220,166,55],.12,.15),dragon:surface([34,65,67],[70,151,170],.10,.20),glow:"rgb(214,245,133)",water:vars["--life-water-glint"],ambient:lighting.ambient,altitude:sunAltitude},elapsed);
  renderLifeWildlife(hero,elapsed);
  paintLifeGeometryGuides(hero,river,waterfall,banyan,cliff);
  configureLifeMeteor(hero,meteorDay,meteorExposure,mode,now.getTime()-previewStart);
  renderLifeMeteor(hero,now.getTime()-previewStart);

  const messageIndex = sceneDate.getUTCHours();
  const messageKey = String(messageIndex);
  if (hero.dataset.lifeMessage !== messageKey) {
    hero.dataset.lifeMessage = messageKey;
    onMessage?.(messageIndex);
  }
  // Clock, date, heading and environment share the same scene timestamp.
  const clock = hero.querySelector<HTMLTimeElement>(".life-content-copy .portal-clock-time");
  const fullDate = hero.querySelector(".portal-clock-date-desktop");
  const shortDate = hero.querySelector(".portal-clock-date-mobile");
  const pad = (v: number) => String(v).padStart(2, "0");
  const time = pad(sceneDate.getUTCHours()) + ":" + pad(sceneDate.getUTCMinutes()) + ":" +
    pad(sceneDate.getUTCSeconds());
  if (clock) {
    if(clock.textContent!==time)clock.textContent=time;
    const label=time+" IST";
    const stamp=sceneTime.toISOString();
    if(clock.getAttribute("aria-label")!==label || clock.dateTime.slice(0,19)!==stamp.slice(0,19)){
      clock.dateTime=stamp;
      clock.setAttribute("aria-label",label);
    }
  }
  const testerTime=hero.querySelector(".life-tester-time");
  if(testerTime&&testerTime.textContent!==time)testerTime.textContent=time;
  const testerDate=hero.querySelector(".life-tester-date");
  const dateLabel=sceneDate.toISOString().slice(0,10);
  if(testerDate&&testerDate.textContent!==dateLabel)testerDate.textContent=dateLabel;
  const testerSeason=hero.querySelector(".life-tester-season");
  const seasonLabel=season.name==="post-monsoon"?"Post-monsoon":season.name[0].toUpperCase()+season.name.slice(1);
  if(testerSeason&&testerSeason.textContent!==seasonLabel)testerSeason.textContent=seasonLabel;
  const yearStart=Date.UTC(sceneDate.getUTCFullYear(),0,1);
  const yearEnd=Date.UTC(sceneDate.getUTCFullYear()+1,0,1);
  const dayNumber=Math.floor((sceneDate.getTime()-yearStart)/86400000)+1;
  const progressLabel="Day "+dayNumber+" / "+((yearEnd-yearStart)/86400000);
  const testerProgress=hero.querySelector(".life-tester-progress");
  if(testerProgress&&testerProgress.textContent!==progressLabel)testerProgress.textContent=progressLabel;
  const dateKey = sceneDate.getUTCFullYear() + "-" + sceneDate.getUTCMonth() + "-" + sceneDate.getUTCDate() + ":" + locale;
  if (hero.dataset.lifeDate !== dateKey) {
    const options: Intl.DateTimeFormatOptions = { day: "numeric", year: "numeric", weekday: "long", month: "long", timeZone: "UTC" };
    if (fullDate) fullDate.textContent = new Intl.DateTimeFormat(locale, options).format(sceneDate);
    if (shortDate) shortDate.textContent = new Intl.DateTimeFormat(locale, {
      ...options, weekday: "short", month: "short",
    }).format(sceneDate);
    hero.dataset.lifeDate = dateKey;
  }
}

function createLifeStars() {
  let seed=872341;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const round=(v: number)=>Number(v.toFixed(3));
  const stars: {x:number;y:number;size:number;brightness:number;duration:number;delay:number;color:string;bright:boolean}[]=[];
  for(let i=0;i<6000&&stars.length<160;i++){
    const x=round(2+random()*96),y=round(3+random()*88);
    if(stars.some(star=>(star.x-x)**2+((star.y-y)*1.6)**2<2.1**2))continue;
    const magnitude=random(),bright=magnitude>.91;
    const size=round(.55+magnitude**3*1.65);
    const brightness=round(.20+magnitude*.78);
    const tone=random();
    stars.push({x,y,size,brightness,duration:round(2.3+random()*8.2),delay:round(-random()*11),color:tone<.19?"#d9e8ff":tone>.84?"#fff0d6":"#f5f7ff",bright});
  }
  return stars;
}

const LIFE_STARS=createLifeStars();

function lifeStarVisibility(solarAltitude: number, moonlight: number, cloud: number) {
  return (1-lifeSmooth((solarAltitude+18)/12))*(1-.55*lifeClamp(moonlight))*(1-.78*lifeSmooth((cloud-.2)/.8));
}

// Shared terrain geometry in the existing 1200 × 212 landscape coordinates.
// Fixed seeds keep rock and vegetation detail stable on hydration and refresh.
type LifeRidge = readonly (readonly [number, number])[];
const LIFE_DISTANT_RIDGE: LifeRidge = [[0,302],[58,283],[100,292],[151,257],[191,274],[236,250],[291,280],[339,268],[391,298],[445,281],[497,305],[551,287],[608,263],[653,280],[705,253],[762,287],[813,272],[875,294],[936,259],[987,274],[1047,250],[1100,282],[1153,264],[1200,278]];
const LIFE_MAIN_RIDGE: LifeRidge = [[0,301],[35,284],[63,277],[95,249],[118,253],[139,233],[162,241],[181,219],[207,227],[230,215],[248,233],[275,238],[296,258],[321,265],[340,260],[365,283],[391,292],[414,311],[446,320],[478,306],[510,319],[546,331],[579,317],[610,327],[644,304],[680,291],[708,303],[736,287],[767,303],[797,316],[832,308],[863,325],[893,310],[926,283],[950,290],[978,272],[1007,288],[1035,303],[1065,298],[1090,315],[1120,292],[1152,281],[1177,293],[1200,286]];
const LIFE_HILL_RIDGE: LifeRidge = [[0,350],[65,340],[122,346],[186,329],[236,338],[286,323],[344,337],[398,347],[457,331],[510,342],[571,352],[632,339],[690,348],[752,331],[813,344],[879,338],[942,349],[1006,332],[1070,343],[1138,330],[1200,345]];
function lifeRidgeY(ridge: LifeRidge,x: number) {
  let i=0;
  while(i<ridge.length-2 && x>ridge[i+1][0]) i++;
  const [x0,y0]=ridge[i],[x1,y1]=ridge[i+1];
  return y0+(y1-y0)*Math.max(0,Math.min(1,(x-x0)/(x1-x0)));
}
function lifeRidgePath(ridge: LifeRidge) {
  return ridge.map(([x,y],i)=>(i?"L":"M")+x+" "+y).join(" ")+" V420 H0Z";
}
function lifeMountainDetail() {
  let seed=438157;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const strata=Array.from({length:112},()=>{
    const x=8+random()*1184,y=lifeRidgeY(LIFE_MAIN_RIDGE,x)+5+random()*64;
    const dx=(random()-.48)*34,dy=9+random()*34;
    return {d:`M${x.toFixed(1)} ${y.toFixed(1)} q${(dx*.35).toFixed(1)} ${(dy*.35).toFixed(1)} ${dx.toFixed(1)} ${dy.toFixed(1)}`,width:.35+random()*1.05,opacity:.12+random()*.32};
  });
  const patches=Array.from({length:190},()=>{
    const x=random()*1200,y=lifeRidgeY(LIFE_MAIN_RIDGE,x)+14+random()*110;
    return {x,y,rx:2+random()*11,ry:1+random()*4,shade:random()>.6,opacity:.13+random()*.31};
  }).filter(p=>p.y<374);
  return {strata,patches};
}
const LIFE_MOUNTAIN_DETAIL=lifeMountainDetail();

const LIFE_RIVER_EDGE = "M0 382 C170 378 242 390 380 381 S620 366 760 374 S1040 357 1200 365";
const LIFE_RIVER_SHAPE = LIFE_RIVER_EDGE + " V420 H0Z";
function lifeRiverWaves() {
  let seed=731921;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  return Array.from({length:7},(_,band)=>{
    const depth=band/6;
    const period=200;
    const lines=Array.from({length:7},(_,i)=>{
      const x=i*period/7+random()*8, y=370+depth*47+random()*4;
      const width=8+depth*20+random()*12;
      const height=.35+depth*.8;
      return {d:`M${x.toFixed(2)} ${y.toFixed(2)} q${(width*.5).toFixed(2)} -${height.toFixed(2)} ${width.toFixed(2)} 0`,opacity:.22+random()*.52,shade:i%3===0};
    });
    return {period,lines,duration:8+band*2.6,width:.45+depth*.8};
  });
}
const LIFE_RIVER_WAVES=lifeRiverWaves();

const LIFE_ISLAND_TOP: LifeRidge = [[605,420],[630,405],[655,393],[690,381],[735,374],[780,369],[825,368],[865,371],[900,368],[940,367],[980,371],[1025,380],[1060,385],[1095,400],[1150,420]];
const LIFE_ISLAND_SHAPE=lifeRidgePath(LIFE_ISLAND_TOP).replace(" V420 H0Z"," V420 H605Z");
function lifeForegroundDetails() {
  let seed=829731;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const round=(v:number)=>Number(v.toFixed(2));
  const point=(min:number,max:number)=>{
    const x=round(min+random()*(max-min)),top=lifeRidgeY(LIFE_ISLAND_TOP,x);
    return {x,y:round(top+6+random()*Math.max(0,411-top-6))};
  };
  return {
    grass:Array.from({length:58},(_,i)=>({...point(650,1100),size:round(3+random()*8),tone:i%3,delay:round(-random()*6)})),
    stones:Array.from({length:22},()=>({...point(665,1090),w:round(3+random()*8),h:round(1.5+random()*3)})),
    flowers:Array.from({length:16},(_,i)=>({...point(690,1055),size:round(3+random()*3),tone:i%3})),
  };
}
const LIFE_FOREGROUND=lifeForegroundDetails();

// Fixed cloud formations in a panoramic sky; animated locally in SVG units.
const LIFE_CLOUD_FORMATIONS = [
  {x:105,y:65,scale:.74,duration:94,delay:-18},
  {x:375,y:112,scale:1.12,duration:76,delay:-39},
  {x:645,y:47,scale:.58,duration:115,delay:-65},
  {x:854,y:102,scale:.93,duration:88,delay:-11},
  {x:1080,y:55,scale:.68,duration:102,delay:-52},
] as const;
function lifeMistStrength(altitude: number, hourAngle: number, moonlight: number) {
  const morning=1-lifeSmooth((hourAngle+20)/40);
  const dawn=lifeSmooth((altitude+17)/12)*(1-lifeSmooth((altitude-2)/30));
  const daylight=lifeSmooth((altitude+5)/35);
  return lifeClamp(.10+.22*dawn*morning+.12*dawn+.07*lifeClamp(moonlight)-.055*daylight);
}

// Two occasional flocks and a solitary gliding bird, with independent timing.
const LIFE_BIRD_FLIGHTS = [
  {y:116,duration:84,delay:-17,direction:1,birds:3,scale:.88},
  {y:160,duration:113,delay:-64,direction:-1,birds:4,scale:.64},
  {y:83,duration:139,delay:-99,direction:1,birds:1,scale:1.05},
] as const;
function lifeNatureActivity(altitude: number, hourAngle: number) {
  const daylight=lifeSmooth((altitude+5)/13);
  const evening=lifeSmooth((hourAngle+15)/30);
  const feeding=1-lifeSmooth((altitude-8)/48);
  const wind=.35+.34*lifeSmooth((altitude+4)/40)+.13*evening*daylight;
  return {birds:daylight*(.52+.48*feeding),wind};
}

const LifeMoonDisc = memo(function LifeMoonDisc() {
  return (
        <div className="life-celestial-disc" data-life-body="lunar">
        <svg width="68" height="68" viewBox="-34 -34 68 68" preserveAspectRatio="xMidYMid meet" focusable="false">
          <defs>
        <clipPath id="life-moon-lit" clipPathUnits="userSpaceOnUse"><path className="life-moon-phase" d="M0 -16 L0 -16Z" /></clipPath>
        <clipPath id="life-moon-disc-clip" clipPathUnits="userSpaceOnUse"><circle cx="0" cy="0" r="16" /></clipPath>
        <radialGradient id="life-moon-surface" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="16"><stop stopColor="var(--life-moon-highland)" /><stop offset=".68" stopColor="var(--life-moon-highland)" /><stop offset="1" stopColor="var(--life-moon-edge)" /></radialGradient>
        <radialGradient id="life-moon-maria"><stop stopColor="#687780" stopOpacity=".72" /><stop offset=".68" stopColor="#85939c" stopOpacity=".6" /><stop offset="1" stopColor="#929ea6" stopOpacity="0" /></radialGradient>
        <radialGradient id="life-crater"><stop offset=".55" stopColor="#747e81" stopOpacity=".42" /><stop offset=".78" stopColor="#a8adaa" stopOpacity=".55" /><stop offset=".9" stopColor="#f8f8ed" stopOpacity=".7" /><stop offset="1" stopColor="#b0b6b3" stopOpacity=".1" /></radialGradient>
        <radialGradient id="life-lunar-halo" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="30">
          <stop offset=".42" stopColor="#dce8f6" stopOpacity=".55" />
          <stop offset="1" stopColor="#c9d6e7" stopOpacity="0" />
        </radialGradient>
          </defs>
      <g>
        <circle r="30" fill="url(#life-lunar-halo)" opacity="var(--life-moon-glow)" />
        <circle r="16" fill="url(#life-moon-surface)" opacity="var(--life-earthshine)" />
        <g clipPath="url(#life-moon-disc-clip)">
        <g clipPath="url(#life-moon-lit)">
        <circle r="16" fill="url(#life-moon-surface)" />
        {Array.from({length: 92},(_,i)=><circle key={i} cx={-15+(i*43%300)/10} cy={-15+(i*67%300)/10} r={.4+(i%6)*.28} fill={i%3?"#a8afb0":"#f9faf2"} opacity=".38" />)}
        <g fill="url(#life-moon-maria)">
          <path d="M-12-8 Q-9-13 -3-12 Q2-10 3-6 Q0-2 -5-2 Q-11-2 -12-8Z" />
          <path d="M1-11 Q8-12 11-6 Q13-1 8 3 Q3 4 1-1 Q-2-5 1-11Z" />
          <path d="M-7-3 Q-3-6 1-2 Q4 3 0 7 Q-4 10 -8 5Z" />
          <path d="M7 3 Q13 2 14 7 Q11 12 7 10 Q3 8 7 3Z" />
        </g>
        <g opacity=".55">
          {Array.from({length: 64},(_,i)=>{const angle=i*2.3999632297; const distance=13*Math.sqrt((i+.5)/64); return <circle key={i} cx={(Math.cos(angle)*distance).toFixed(2)} cy={(Math.sin(angle)*distance).toFixed(2)} r={.22+(i%7)*.17} fill="url(#life-crater)" />;})}
        </g>
        <g stroke="#dedfd8" strokeWidth=".18" opacity=".25">
          {Array.from({length: 12},(_,i)=><path key={i} d="M6 10 L6 5" transform={`rotate(${i*30} 6 10)`} />)}
        </g>
        <circle cx="6" cy="10" r="1.35" fill="url(#life-crater)" />
        </g>
        </g>
      </g>
        </svg>
        </div>
  );
});

const LifeStarField = memo(function LifeStarField() {
  return <div className="life-star-field">
        {LIFE_STARS.map((star, i) => (
          <span key={i} className={`life-star-point${star.bright?" life-star-bright":""}`} style={{
            left: `${star.x}%`, top: `${star.y}%`,
            width: star.size, height: star.size, opacity: star.brightness, backgroundColor:star.color,
            animationDuration: `${star.duration}s`, animationDelay: `${star.delay}s`,
          }} />
        ))}

  </div>;
});

const LifeArtwork = memo(function LifeArtwork() {
  const [mountainReady, setMountainReady] = useState(false);
  const [cliffReady, setCliffReady] = useState(false);
  useEffect(() => {
    // Use native image loading rather than depending on SVG load events.
    let active = true;
    const cliff = new window.Image();
    const cliffLoaded = () => { if (active) setCliffReady(cliff.naturalWidth > 0); };
    cliff.onload = cliffLoaded;
    cliff.onerror = () => { if (active) setCliffReady(false); };
    cliff.src = "/shivanyams-left-cliff.webp";
    if (cliff.complete) cliffLoaded();
    const mountain = new window.Image();
    const ready = () => {
      if (active) setMountainReady(mountain.naturalWidth > 0);
    };
    mountain.onload = ready;
    mountain.onerror = () => { if (active) setMountainReady(false); };
    mountain.src = "/shivanyams-mountains.webp";
    if (mountain.complete) ready();
    return () => {
      active = false;
      mountain.onload = null;
      mountain.onerror = null;
      cliff.onload = null;
      cliff.onerror = null;
    };
  }, []);
  return (
    <div className="life-scene-stage" aria-hidden="true">
      <div className="life-atmosphere-horizon" />
      <div className="life-night-sky" aria-hidden="true">
        <LifeStarField />
        <span className="life-wishing-star" />
      </div>
      <div className="life-celestial-layer" aria-hidden="true">
        <div className="life-solar-scatter" />
        <div className="life-lunar-scatter" />
        <div className="life-celestial-disc" data-life-body="solar">
          <span className="life-solar-light-halo" />
          <span className="life-solar-light-corona" />
          <span className="life-solar-light-bloom" />
          <span className="life-solar-photosphere" />
        </div>
        <LifeMoonDisc />
      </div>
      {!LIFE_ENGINE_CONFIG.showClouds&&<svg className="life-artwork life-sky-layer" viewBox="0 0 1200 420" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id="life-cloud-body" cx=".40" cy=".27" r=".73">
            <stop stopColor="var(--life-cloud)" stopOpacity=".96" />
            <stop offset=".48" stopColor="var(--life-cloud)" stopOpacity=".76" />
            <stop offset=".79" stopColor="var(--life-cloud-shadow)" stopOpacity=".48" />
            <stop offset="1" stopColor="var(--life-cloud-shadow)" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="life-cloud-wisp">
            <stop stopColor="var(--life-cloud)" stopOpacity=".64" />
            <stop offset="1" stopColor="var(--life-cloud)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g className="life-clouds">
          {LIFE_CLOUD_FORMATIONS.map((cloud,i)=>(
            <g key={i} className={i===2||i===4?"life-cloud-distant":undefined} transform={`translate(${cloud.x} ${cloud.y}) scale(${cloud.scale})`}>
              <g className="life-cloud" style={{animationDuration:`${cloud.duration}s`,animationDelay:`${cloud.delay}s`}}>
                <ellipse cx="-13" cy="12" rx="106" ry="18" fill="url(#life-cloud-wisp)" />
                {Array.from({length:9},(_,j)=>{
                  const x=-88+j*21,y=-5-(j*13%22),rx=24+(j*7%19),ry=13+(j*11%14);
                  return <ellipse key={j} cx={x} cy={y} rx={rx} ry={ry} fill="url(#life-cloud-body)" />;
                })}
                <ellipse cx="-5" cy="9" rx="93" ry="17" fill="url(#life-cloud-body)" />
                <ellipse cx="39" cy="19" rx="83" ry="8" fill="url(#life-cloud-wisp)" opacity=".65" />
              </g>
            </g>
          ))}
        </g>
      </svg>}
      {!LIFE_ENGINE_CONFIG.showBirds&&<svg className="life-bird-sky" viewBox="0 0 1200 420" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <g className="life-birds" fill="var(--life-bird-color)">
          {LIFE_BIRD_FLIGHTS.map((flight,i)=>(
            <g key={i} className={i===1?"life-bird-distant":undefined} transform={`translate(${flight.direction===1?0:1200} ${flight.y}) scale(${flight.direction} 1)`}>
              <g className="life-bird-flight" style={{animationDuration:`${flight.duration}s`,animationDelay:`${flight.delay}s`}}>
                {Array.from({length:flight.birds},(_,j)=>(
                  <g key={j} transform={`translate(${-j*32} ${(j%2?1:-1)*j*9}) scale(${(flight.scale*(1-j*.065)).toFixed(3)})`}>
                    <g className="life-bird-glide" style={{animationDelay:`${-j*.41-i*.7}s`}}>
                      <path d="M-5 1 Q-3 -2 2 -1 Q5 -2 7 0 L3 2 L-3 2 L-8 4 L-6 1Z" />
                      <path className="life-bird-wing life-bird-wing-upper" style={{animationDelay:`${-j*.13-i*.19}s`}} d="M0 0 Q-7 -8 -16 -6 Q-10 -1 -4 2Z" />
                      <path className="life-bird-wing life-bird-wing-lower" style={{animationDelay:`${-j*.13-i*.19}s`}} d="M0 1 Q-7 7 -15 5 Q-9 2 -4 -1Z" />
                    </g>
                  </g>
                ))}
              </g>
            </g>
          ))}
        </g>
      </svg>}
      <svg className="life-terrain" viewBox="0 208 1200 212" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="life-valley-mist">
          <stop stopColor="var(--life-mist-color)" stopOpacity=".8" />
          <stop offset=".48" stopColor="var(--life-mist-color)" stopOpacity=".46" />
          <stop offset="1" stopColor="var(--life-mist-color)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="life-mountain-distance" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="var(--life-mountain-distant)" />
          <stop offset="1" stopColor="var(--life-mountain-haze)" />
        </linearGradient>
        <linearGradient id="life-mountain-depth" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="var(--life-rock-light)" />
          <stop offset=".35" stopColor="var(--life-mountain-slope)" />
          <stop offset=".76" stopColor="var(--life-near)" />
          <stop offset="1" stopColor="var(--life-mountain-forest)" />
        </linearGradient>
        <linearGradient id="life-mountain-woodland" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="var(--life-mountain-slope)" />
          <stop offset="1" stopColor="var(--life-mountain-forest)" />
        </linearGradient>
        <clipPath id="life-main-mountain-clip"><path d={lifeRidgePath(LIFE_MAIN_RIDGE)} /></clipPath>
        {LIFE_RIVER_WAVES.map((band,i)=>(
          <g key={i} id={`life-river-tile-${i}`} fill="none" strokeLinecap="round">
            {band.lines.map((line,j)=><path key={j} d={line.d} stroke={line.shade?"var(--life-water-near)":"var(--life-water-glint)"} opacity={line.opacity} />)}
          </g>
        ))}
        <linearGradient id="life-river-depth" gradientUnits="userSpaceOnUse" x1="0" y1="360" x2="0" y2="420">
          <stop stopColor="var(--life-water-far)" />
          <stop offset=".23" stopColor="var(--life-water-shallow)" />
          <stop offset=".48" stopColor="var(--life-water)" />
          <stop offset=".82" stopColor="var(--life-water-deep)" />
          <stop offset="1" stopColor="var(--life-water-near)" />
        </linearGradient>
        <linearGradient id="life-river-bank" gradientUnits="userSpaceOnUse" x1="0" y1="350" x2="0" y2="388">
          <stop stopColor="var(--life-mountain-forest)" />
          <stop offset=".62" stopColor="var(--life-bank-earth)" />
          <stop offset="1" stopColor="var(--life-water-shallow)" />
        </linearGradient>
        <linearGradient id="life-river-reflect-fade" gradientUnits="userSpaceOnUse" x1="0" y1="365" x2="0" y2="420">
          <stop stopColor="white" stopOpacity=".55" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id="life-river-reflect-mask" maskUnits="userSpaceOnUse" x="0" y="350" width="1200" height="70">
          <rect x="0" y="350" width="1200" height="70" fill="url(#life-river-reflect-fade)" />
        </mask>
        <radialGradient id="life-water-reflection" gradientUnits="userSpaceOnUse" cx="600" cy="401" r="250" gradientTransform="translate(0 303) scale(1 .25)">
          <stop stopColor="var(--life-reflection-color)" stopOpacity=".85" />
          <stop offset=".42" stopColor="var(--life-reflection-color)" stopOpacity=".32" />
          <stop offset="1" stopColor="var(--life-reflection-color)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="life-falls-water" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="var(--life-falls-shadow)" stopOpacity=".72" />
          <stop offset=".23" stopColor="var(--life-falls-light)" stopOpacity=".92" />
          <stop offset=".48" stopColor="var(--life-falls-core)" />
          <stop offset=".76" stopColor="var(--life-falls-light)" />
          <stop offset="1" stopColor="var(--life-falls-shadow)" stopOpacity=".55" />
        </linearGradient>
        <radialGradient id="life-falls-mist">
          <stop stopColor="var(--life-falls-core)" stopOpacity=".62" />
          <stop offset=".45" stopColor="var(--life-falls-light)" stopOpacity=".28" />
          <stop offset="1" stopColor="var(--life-falls-light)" stopOpacity="0" />
        </radialGradient>
        <clipPath id="life-falls-stream-clip" clipPathUnits="userSpaceOnUse">
          <path d="M268 288 Q278 284 291 289 L296 299 C287 310 292 324 289 336 S294 352 302 363 Q307 372 325 384 L282 386 Q272 376 273 363 C276 349 268 339 271 326 S270 302 264 298Z" />
        </clipPath>
        <clipPath id="life-river-clip" clipPathUnits="userSpaceOnUse">
          <path d={LIFE_RIVER_SHAPE} />
        </clipPath>
      </defs>
      <g className="life-landscape">
        <g className="life-mountain-art">
        <g opacity={mountainReady ? 0 : 1}>
        <path fill="url(#life-mountain-distance)" d={lifeRidgePath(LIFE_DISTANT_RIDGE)} />
        <g className="life-valley-mist" opacity={LIFE_ENGINE_CONFIG.showFog?0:"var(--life-mist-opacity)"} fill="url(#life-valley-mist)">
          <ellipse className="life-mist-drift" cx="380" cy="310" rx="300" ry="25" />
          <ellipse className="life-mist-drift" cx="880" cy="305" rx="345" ry="21" style={{animationDelay:"-27s",animationDuration:"86s"}} />
        </g>
        <path fill="url(#life-mountain-depth)" d={lifeRidgePath(LIFE_MAIN_RIDGE)} />
        <g clipPath="url(#life-main-mountain-clip)">
          <g fill="var(--life-rock-light)" opacity="var(--life-rock-east-opacity)">
            <path d="M0 313 L95 249 L88 278 L63 302 L44 326 L12 347Z M139 233 L162 241 L147 264 L132 272 L112 306 L82 326Z M181 219 L207 227 L185 254 L170 264 L158 296 L123 324Z M230 215 L248 233 L231 258 L216 268 L201 296 L174 329Z M296 258 L340 260 L319 285 L302 291 L286 326 L256 341Z M680 291 L708 303 L687 317 L667 339 L642 352Z M978 272 L1007 288 L990 307 L961 327 L936 350Z" />
          </g>
          <g fill="var(--life-rock-shadow)" opacity=".44">
            <path d="M95 249 L118 253 L139 233 L121 277 L105 297 L126 327 L85 347 L91 302Z M181 219 L207 227 L230 215 L211 253 L204 281 L233 323 L209 352 L185 300Z M248 233 L275 238 L296 258 L278 279 L268 302 L296 341 L265 361 L248 314Z M340 260 L365 283 L391 292 L371 314 L399 353 L362 367 L334 320Z M736 287 L767 303 L797 316 L771 342 L741 357 L719 326Z M978 272 L1007 288 L1035 303 L1010 319 L1047 348 L1001 365 L969 321Z" />
          </g>
          <g fill="var(--life-rock-light)" opacity="var(--life-rock-west-opacity)">
            <path d="M230 215 L248 233 L275 238 L263 252 L270 270 L254 290 L238 267Z M340 260 L365 283 L391 292 L379 303 L390 325 L359 310Z M978 272 L1007 288 L1035 303 L1021 320 L995 305Z" />
          </g>
          <g fill="none" strokeLinecap="round">
            {LIFE_MOUNTAIN_DETAIL.strata.map((line,i)=><path key={i} d={line.d} stroke={i%3===0?"var(--life-rock-light)":"var(--life-rock-shadow)"} strokeWidth={line.width} opacity={line.opacity} />)}
          </g>
          <g>
            {LIFE_MOUNTAIN_DETAIL.patches.map((patch,i)=><ellipse key={i} cx={patch.x.toFixed(2)} cy={patch.y.toFixed(2)} rx={patch.rx.toFixed(2)} ry={patch.ry.toFixed(2)} fill={patch.shade?"var(--life-mountain-forest)":"var(--life-mountain-slope)"} opacity={patch.opacity} />)}
          </g>
          {/* The waterfall follows this cliff and its lower rocky ledge. */}
          <path fill="var(--life-rock-shadow)" opacity=".64" d="M252 288 L270 281 L293 286 L311 302 L308 326 L323 351 L296 368 L250 357 L259 335 L248 314Z" />
          <path fill="var(--life-rock-light)" opacity=".66" d="M252 288 L270 281 L293 286 L311 302 L297 306 L278 298 L260 301Z M259 305 L269 304 L265 331 L272 353 L259 356 L253 333Z M292 304 L300 308 L298 332 L310 350 L302 357 L290 336Z" />
          <path fill="none" stroke="var(--life-rock-shadow)" strokeWidth="1.4" opacity=".6" d="M280 304 L277 324 L284 346 M290 307 L285 326 L292 351 M269 311 L271 332 L266 348" />
        </g>
        <g className="life-valley-mist" opacity={LIFE_ENGINE_CONFIG.showFog?0:"var(--life-mist-opacity)"} fill="url(#life-valley-mist)">
          <ellipse className="life-mist-drift" cx="440" cy="340" rx="232" ry="16" style={{animationDelay:"-15s",animationDuration:"67s"}} />
          <ellipse className="life-mist-drift" cx="825" cy="341" rx="270" ry="19" style={{animationDelay:"-36s",animationDuration:"79s"}} />
        </g>
        <path fill="url(#life-mountain-woodland)" d={lifeRidgePath(LIFE_HILL_RIDGE)} />
        <g fill="var(--life-mountain-forest)" opacity=".72">
          {Array.from({length:76},(_,i)=>{
            const x=i*16.1,y=lifeRidgeY(LIFE_HILL_RIDGE,x)+5+(i*13%10);
            const r=2+(i*7%5)*.55;
            return <path key={i} d={`M${x-r*1.8} ${y+3} q-${r*.5} -${r} ${r*.8} -${r*1.5} q${r} -${r*2} ${r*2} 0 q${r*1.5} ${r*.6} ${r*.8} ${r*1.5}Z`} />;
          })}
        </g>
        <path fill="var(--life-ground)" opacity=".72" d="M0 379 Q120 362 230 380 T455 371 Q560 352 674 370 T902 359 Q1070 347 1200 359 V420 H0Z" />
        </g>
        {mountainReady && <image className="life-realistic-mountains" href="/shivanyams-mountains.webp" x="-12" y="151" width="1240" height="236" preserveAspectRatio="none" onError={()=>setMountainReady(false)} />}
        {cliffReady && <image className="life-realistic-mountains life-left-cliff" href="/shivanyams-left-cliff.webp" x="0" y="224" width="445" height="164" preserveAspectRatio="none" onError={()=>setCliffReady(false)} />}
        </g>
        {!LIFE_ENGINE_CONFIG.showRiver&&<>
        <g className="life-river-bank">
          <path d={LIFE_RIVER_EDGE} fill="none" stroke="url(#life-river-bank)" strokeWidth="12" />
          <path d={LIFE_RIVER_EDGE} fill="none" stroke="var(--life-bank-earth)" strokeWidth="2.5" opacity=".8" />
        </g>
        <g className="life-river" clipPath="url(#life-river-clip)">
          <rect x="0" y="350" width="1200" height="70" fill="url(#life-river-depth)" />
          <g mask="url(#life-river-reflect-mask)" opacity="var(--life-river-land-reflection)">
            <g transform="translate(0 451) scale(1 -.20)">
              <path d={lifeRidgePath(LIFE_DISTANT_RIDGE)} fill="var(--life-mountain-distant)" opacity=".46" />
              <path d={lifeRidgePath(LIFE_MAIN_RIDGE)} fill="var(--life-mountain-forest)" opacity=".64" />
            </g>
          </g>
          <rect x="0" y="350" width="1200" height="70" fill="url(#life-water-reflection)" opacity="var(--life-reflection-opacity)" />
          <g fill="none" strokeLinecap="round">
            {LIFE_RIVER_WAVES.map((band,i)=>(
              <g key={i} className="life-water-current" style={{animationDuration:`calc(${band.duration}s * var(--life-flow-duration))`,animationDelay:`${-i*1.7}s`}} strokeWidth={band.width}>
                {Array.from({length:8},(_,tile)=>(
                  <use key={tile} href={`#life-river-tile-${i}`} x={(tile-1)*band.period} />
                ))}
              </g>
            ))}
          </g>
          <g className="life-river-shimmer" fill="none" stroke="var(--life-reflection-color)" strokeLinecap="round" opacity="var(--life-reflection-opacity)">
            {Array.from({length:14},(_,i)=><path key={i} d={`M${-15-(i*11%37)} ${376+i*3} q${18+i*2} -.65 ${36+i*4} 0`} strokeWidth={.6+i*.04} opacity={.27+(i%4)*.13} />)}
          </g>
          <path d={LIFE_RIVER_EDGE} fill="none" stroke="var(--life-water-glint)" strokeWidth="1.2" opacity=".43" />
        </g>
        </>}
        {!LIFE_ENGINE_CONFIG.showWaterfall&&<g className="life-waterfall">
          {/* Small feeder stream, steep face, and a shallow run into the river. */}
          <path fill="var(--life-falls-shadow)" opacity=".86" d="M257 285 Q274 281 291 288 L299 298 C290 317 293 339 299 354 Q307 372 332 384 L277 389 Q263 376 268 357 L265 331 Q270 311 260 299Z" />
          <path fill="url(#life-falls-water)" d="M268 288 Q278 284 291 289 L296 299 C287 310 292 324 289 336 S294 352 302 363 Q307 372 325 384 L282 386 Q272 376 273 363 C276 349 268 339 271 326 S270 302 264 298Z" />
          <g clipPath="url(#life-falls-stream-clip)" fill="none" strokeLinecap="round">
            {Array.from({length:11},(_,i)=>{
              const x=265+i*2.9;
              return <path key={i} className="life-falls-current" d={`M${x} 285 Q${x+5} 301 ${x+2} 317 T${x+5} 349 Q${x+9} 371 ${x+29} 390`} stroke={i%3===0?"var(--life-falls-shadow)":"var(--life-falls-core)"} strokeWidth={.75+(i%4)*.32} strokeDasharray={`${5+i%5*3} ${27-i%5*3}`} opacity={.36+(i%3)*.18} style={{animationDuration:`calc(${.68+(i%5)*.13}s * var(--life-flow-duration))`,animationDelay:`${-i*.17}s`,strokeDashoffset:0}} />;
            })}
          </g>
          <path fill="none" stroke="var(--life-falls-light)" strokeWidth="2.2" opacity=".75" d="M265 291 Q279 284 294 291" strokeLinecap="round" />
          <g className="life-falls-pool" clipPath="url(#life-river-clip)" fill="none" stroke="var(--life-falls-light)">
            {Array.from({length:3},(_,i)=><ellipse key={i} className="life-falls-ring" cx="307" cy="387" rx={18+i*8} ry={2.2+i*.9} strokeWidth=".8" style={{animationDelay:`${-i*.7}s`}} />)}
          </g>
          <g>
            {Array.from({length:5},(_,i)=><ellipse key={i} className="life-falls-spray" cx={282+i*11} cy={379+(i%2)*4} rx={14+i%3*5} ry={5+i%3*2} fill="url(#life-falls-mist)" style={{animationDelay:`${-i*.53}s`,animationDuration:`${2.4+i*.35}s`}} />)}
          </g>
          <g fill="var(--life-falls-core)">
            {Array.from({length:12},(_,i)=><circle key={i} className="life-falls-droplet" cx={281+(i*17)%43} cy={380+(i*7)%6} r={.45+(i%3)*.27} style={{animationDelay:`${-i*.11}s`,animationDuration:`${.7+(i%4)*.14}s`}} />)}
          </g>
        </g>}
      </g>
      </svg>
      <svg className="life-artwork life-foreground-layer" viewBox="600 88 600 332" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="life-island-soil" gradientUnits="userSpaceOnUse" x1="0" y1="365" x2="0" y2="420">
          <stop stopColor="var(--life-grass-light)" />
          <stop offset=".38" stopColor="var(--life-ground)" />
          <stop offset=".82" stopColor="var(--life-grass-deep)" />
          <stop offset="1" stopColor="var(--life-bank-earth)" />
        </linearGradient>
        <linearGradient id="life-island-stone" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="var(--life-stone-light)" />
          <stop offset="1" stopColor="var(--life-rock-shadow)" />
        </linearGradient>
        <clipPath id="life-island-clip"><path d={LIFE_ISLAND_SHAPE} /></clipPath>
      </defs>
      <g className="life-focus">
        {!LIFE_ENGINE_CONFIG.showLandscape&&<>
        <path d={LIFE_ISLAND_SHAPE} fill="url(#life-island-soil)" />
        <g clipPath="url(#life-island-clip)">
          <path fill="var(--life-grass-deep)" opacity=".34" d="M600 414 Q705 392 762 398 T870 391 T990 400 T1150 413 V420 H600Z" />
          <path fill="var(--life-grass-light)" opacity=".38" d="M625 409 Q690 383 758 383 T889 381 T1010 386 L1060 396 Q932 393 857 395 T705 399Z" />
          {LIFE_FOREGROUND.stones.map((stone,i)=>(
            <g key={i} transform={`translate(${stone.x} ${stone.y}) scale(${stone.w} ${stone.h})`}>
              <ellipse rx="1.12" ry=".65" cy=".5" fill="var(--life-rock-shadow)" opacity=".30" />
              <path d="M-1 0 L-.62 -1 L.24 -1.3 L.85 -.4 L1 .3 Q0 1 -1 0Z" fill="url(#life-island-stone)" />
            </g>
          ))}
        </g>
        <g className="life-grasses">
          {LIFE_FOREGROUND.grass.map((grass,i)=>(
            <g key={i} transform={`translate(${grass.x} ${grass.y}) scale(${grass.size})`}>
              <path className="life-grass-blades" d="M0 0 Q-.2 -.65 -.62 -.85 Q-.1 -.4 0 0 M0 0 Q.1 -.65 0 -1 Q.4 -.55 0 0 M0 0 Q.3 -.5 .65 -.72 Q.4 -.3 0 0Z" fill={["var(--life-grass-deep)","var(--life-leaf)","var(--life-grass-light)"][grass.tone]} style={{animationDelay:`${grass.delay}s`}} />
            </g>
          ))}
        </g>
        </>}
        {!LIFE_ENGINE_CONFIG.showPlants&&<>
        <g className="life-plant">
          {[{x:737,y:389,s:.70},{x:805,y:393,s:.48},{x:1035,y:397,s:.62}].map((plant,i)=>(
            <g key={i} transform={`translate(${plant.x} ${plant.y}) scale(${plant.s})`}>
              <g className="life-plant-sway" style={{animationDelay:`${-i*1.4}s`}}>
                <path d="M0 0 Q-5 -13 1 -36 M-1 -12 L-16 -21 M0 -21 L16 -30" className="life-branches" strokeWidth="1.8" fill="none" />
                <path className="life-leaf" d="M-1 -12 Q-22 -30 -25 -19 Q-16 -7 -1 -12 M0 -21 Q19 -39 24 -30 Q15 -18 0 -21" />
                <path className="life-leaf-light" d="M1 -29 Q-9 -44 -12 -38 Q-11 -27 1 -29 M1 -36 Q9 -49 13 -41 Q10 -34 1 -36" />
              </g>
            </g>
          ))}
        </g>
        <g className="life-flowers">
          {LIFE_FOREGROUND.flowers.map((flower,i)=>(
            <g key={i} transform={`translate(${flower.x} ${flower.y}) scale(${flower.size})`}>
              <g className="life-plant-sway">
                <path d="M0 0 Q-.2 -.8 0 -1.8" stroke="var(--life-grass-deep)" strokeWidth=".22" fill="none" />
                <g transform="translate(0 -1.8)" fill={["#f5e3b1","#e8bec4","#e5e7d9"][flower.tone]}>
                  <ellipse cy="-.36" rx=".25" ry=".43"/><ellipse cy=".36" rx=".25" ry=".43"/><ellipse cx="-.36" rx=".43" ry=".25"/><ellipse cx=".36" rx=".43" ry=".25"/><circle r=".20" fill="#c9a461"/>
                </g>
              </g>
            </g>
          ))}
        </g>
        </>}
      </g>
        {!LIFE_ENGINE_CONFIG.showBanyan&&<foreignObject x="855" y="191" width="245" height="190" className="life-banyan">
          <BanyanTree living />
        </foreignObject>}
      </svg>
    </div>
  );
});

// Approximate recurring shower windows in a leap-year calendar, not forecasts.
function lifeMeteorShower(day: number) {
  const peaks=[[2,2,1.4],[111,3,.7],[125,5,.8],[224,6,1.5],[294,5,.8],[321,3,.9],[347,5,1.6]];
  return 1+Math.max(...peaks.map(([peak,width,strength])=>{
    const distance=Math.min(Math.abs(day-peak),366-Math.abs(day-peak));
    return strength*Math.max(0,1-distance/width);
  }));
}
function lifeMeteorVisibility(sunAltitude: number, moonlight: number, cloud: number) {
  return (1-lifeSmooth((sunAltitude+18)/6))*(1-.65*lifeClamp(moonlight))*(1-lifeSmooth((cloud-.45)/.43));
}
function lifeMeteorRandom(slot: number, channel: number) {
  let n=(Math.imul(slot+1,0x9e3779b1)^Math.imul(channel+1,0x85ebca6b))>>>0;
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
function lifeMeteorEvent(slot: number, period: number, day: number, exposure: number, test: boolean) {
  const r=(channel: number)=>lifeMeteorRandom(slot,channel);
  const chance=Math.min(.96,(test?.90:.48)*lifeMeteorShower(day)*exposure);
  const duration=Math.min(period*.48,650+r(1)*700);
  return {enabled:r(0)<chance,start:period*.12+r(2)*Math.max(0,period*.72-duration),duration,
    x:.14+r(3)*.72,y:.06+r(4)*.23,direction:r(5)<.5?-1:1,
    distance:.12+r(6)*.14,drop:.07+r(7)*.12,length:.05+r(8)*.06,brightness:.65+r(9)*.35};
}
type LifeMeteorEvent = ReturnType<typeof lifeMeteorEvent>;
type LifeMeteorState = {day:number;exposure:number;period:number;test:boolean;slot:number;event:LifeMeteorEvent|null;active:boolean};
const LIFE_METEORS=new WeakMap<HTMLElement,LifeMeteorState>();
function configureLifeMeteor(hero: HTMLElement, day: number, exposure: number, mode: LifePreview, elapsed: number) {
  const test=hero.dataset.lifeLayer==="meteor";
  const speed=LIFE_SPEEDS[mode];
  const period=test?4200:speed?Math.max(800,Math.min(8000,speed*.12)):40000;
  let state=LIFE_METEORS.get(hero);
  if(!state||state.period!==period||state.test!==test||Math.floor(Math.max(0,elapsed)/period)<state.slot){
    state={day,exposure,period,test,slot:-1,event:null,active:false};
    LIFE_METEORS.set(hero,state);
  }
  state.day=day;state.exposure=exposure;
}
function renderLifeMeteor(hero: HTMLElement, elapsed: number) {
  const state=LIFE_METEORS.get(hero);
  const meteor=hero.querySelector<HTMLElement>(".life-wishing-star");
  if(!state||!meteor)return;
  const hide=()=>{if(state.active||meteor.style.opacity!=="0"){meteor.style.opacity="0";state.active=false;}};
  if(document.hidden||lifeReducedMotion(hero)||state.exposure<.015){hide();return;}
  const time=Math.max(0,elapsed),slot=Math.floor(time/state.period);
  if(slot!==state.slot){state.slot=slot;state.event=lifeMeteorEvent(slot,state.period,state.day,state.exposure,state.test);}
  const event=state.event;
  if(!event?.enabled){hide();return;}
  const progress=(time%state.period-event.start)/event.duration;
  if(progress<0||progress>=1){hide();return;}
  const sky=meteor.parentElement;
  if(!sky)return;
  const width=sky.clientWidth,height=sky.clientHeight;
  const direction=event.x<.3?1:event.x>.7?-1:event.direction;
  const dx=direction*width*event.distance,dy=height*event.drop;
  const length=Math.max(12,Math.min(112,width*event.length));
  const angle=Math.atan2(dy,dx)*180/Math.PI;
  const fade=lifeSmooth(progress/.12)*(1-lifeSmooth((progress-.55)/.45));
  meteor.style.width=length+"px";
  meteor.style.transform="translate3d("+(width*event.x+dx*progress-length)+"px,"+(height*event.y+dy*progress)+"px,0) rotate("+angle+"deg) scaleX("+(.3+.7*lifeSmooth(progress/.35))+")";
  meteor.style.opacity=(fade*event.brightness*state.exposure).toFixed(3);
  state.active=true;
}


function paintLifeGeometryGuides(hero:HTMLElement,river:LifeRiverValues,waterfall:LifeWaterfallValues,banyan:LifeBanyanValues,cliff:LifeCliffGeometry){
 const svg=hero.querySelector<SVGSVGElement>("[data-life-geometry-guides]");if(!svg)return;
 const w=Math.max(1,hero.clientWidth),h=Math.max(1,hero.clientHeight),g=lifeSceneLayout(w,h);
 const fall=lifeWaterfallGeometry(cliff,waterfall.width),tree=lifeBanyanGeometry(w,h,banyan.scale);
 const set=(selector:string,attrs:Record<string,string|number>)=>{const node=svg.querySelector(selector);if(!node)return;for(const [key,value] of Object.entries(attrs)){const next=String(value);if(node.getAttribute(key)!==next)node.setAttribute(key,next);}};
 svg.setAttribute("viewBox",`0 0 ${w} ${h}`);
 const path=(fn:(x:number)=>number)=>Array.from({length:65},(_,i)=>`${i===0?"M":"L"}${(i*w/64).toFixed(2)} ${fn(i*w/64).toFixed(2)}`).join(" ");
 set("[data-guide-mountain]",{x:1,y:g.mountainTop,width:Math.max(1,w-2),height:g.mountainHeight});
 set("[data-guide-river]",{d:path(x=>lifeRiverEdge(x,w,h,river.level))});
 set("[data-guide-ground]",{d:path(x=>lifeLandscapeEdge(x,w,h))});
 set("[data-guide-fall]",{x1:fall.x,y1:fall.top,x2:fall.impactX,y2:fall.bottom});
 set("[data-guide-source]",{cx:fall.x,cy:fall.top});
 set("[data-guide-impact]",{cx:fall.impactX,cy:fall.bottom});
 set("[data-guide-tree]",{cx:tree.x,cy:tree.y});
 set("[data-guide-crown]",{cx:tree.x,cy:tree.y-tree.size*.65,rx:tree.size*.67,ry:tree.size*.35});
 const readout=hero.querySelector(".life-tester-geometry");
 if(readout){const value=`${w} × ${h}px · Fall ${Math.round(fall.x/w*100)}%, ${Math.round(fall.top/h*100)}% → ${Math.round(fall.bottom/h*100)}% · Tree ${Math.round(tree.x/w*100)}%, ${Math.round(tree.y/h*100)}%`;if(readout.textContent!==value)readout.textContent=value;}
}
const LifeGeometryGuides=memo(function LifeGeometryGuides({mode}:{mode:LifeGeometryPreview}){
 return <div className="life-celestial-layer" style={{zIndex:LIFE_SCENE_DEPTH.guides}} aria-hidden="true">
   <svg data-life-geometry-guides width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 1200 420" focusable="false" fill="none" strokeWidth="1.5" strokeDasharray="5 4">
     {mode==="full"&&<><rect data-guide-mountain stroke="#fde047"/><path data-guide-river stroke="#67e8f9"/><path data-guide-ground stroke="#bef264"/><ellipse data-guide-crown stroke="#f0abfc"/></>}
     <line data-guide-fall stroke="#67e8f9"/>
     <g stroke="#fff" fill="#0284c7" strokeDasharray="none"><circle data-guide-source r="5"/><circle data-guide-impact r="5"/></g>
     <circle data-guide-tree r="5" fill="#a21caf" stroke="#fff" strokeDasharray="none"/>
   </svg>
 </div>;
});
function LifeTesterGroup({title,children,initialOpen=false}:{title:string;children:ReactNode;initialOpen?:boolean}){
 return <details open={initialOpen} style={{border:"1px solid #d5dce6",borderRadius:7,padding:"8px 9px",minWidth:0}}>
   <summary style={{cursor:"pointer",fontWeight:700,color:"#25354b",lineHeight:1.5}}>{title}</summary>
   <div style={{display:"grid",gap:9,paddingTop:9,minWidth:0}}>{children}</div>
 </details>;
}

function LifeHero() {
  const { language } = usePortalLanguage();
  const locale=language==="mr"?"mr-IN":language==="hi"?"hi-IN":"en-IN";
  const languageIndex=language==="mr"?1:language==="hi"?2:0;
  const heroRef=useRef<HTMLElement>(null);
  const timeline=useRef({started:0,anchor:0,pausedAt:0});
  const [mode,setMode]=useState<LifeTesterMode>("auto");
  const [dailyPreset,setDailyPreset]=useState<LifeDailyPreset>("cycle");
  const [dailySpeed,setDailySpeed]=useState<LifePreview>("preview");
  const [annualSpeed,setAnnualSpeed]=useState<LifePreview>("year10");
  const [lunarSpeed,setLunarSpeed]=useState<LifePreview>("lunarMinute");
  const [messageIndex,setMessageIndex]=useState<number|null>(null);
  const [manualMinute,setManualMinute]=useState(720);
  const [selectedDate,setSelectedDate]=useState("");
  const [season,setSeason]=useState<LifeSeasonChoice>("spring");
  const [dailySeason,setDailySeason]=useState<LifeSeasonChoice|"auto">("auto");
  const [layer,setLayer]=useState<LifeLayer>("all");
  const [cloudOptions,setCloudOptions]=useState<LifeCloudOptions>(LIFE_CLOUD_OPTIONS);
  const [fogOptions,setFogOptions]=useState<LifeFogOptions>(LIFE_FOG_OPTIONS);
  const [weatherOptions,setWeatherOptions]=useState<LifeWeatherOptions>(LIFE_WEATHER_OPTIONS);
  const [windOptions,setWindOptions]=useState<LifeWindOptions>(LIFE_WIND_OPTIONS);
  const [birdOptions,setBirdOptions]=useState<LifeBirdOptions>(LIFE_BIRD_OPTIONS);
  const [lightingOptions,setLightingOptions]=useState<LifeLightingOptions>(LIFE_LIGHTING_OPTIONS);
  const [environmentOptions,setEnvironmentOptions]=useState<LifeEnvironmentOptions>(LIFE_ENVIRONMENT_OPTIONS);
  const [waterOptions,setWaterOptions]=useState<LifeWaterOptions>(LIFE_WATER_OPTIONS);
  const [waterfallOptions,setWaterfallOptions]=useState<LifeWaterfallOptions>(LIFE_WATERFALL_OPTIONS);
  const [riverOptions,setRiverOptions]=useState<LifeRiverOptions>(LIFE_RIVER_OPTIONS);
  const [landscapeOptions,setLandscapeOptions]=useState<LifeLandscapeOptions>(LIFE_LANDSCAPE_OPTIONS);
  const [banyanOptions,setBanyanOptions]=useState<LifeBanyanOptions>(LIFE_BANYAN_OPTIONS);
  const [plantOptions,setPlantOptions]=useState<LifePlantOptions>(LIFE_PLANT_OPTIONS);
  const [wildlifeOptions,setWildlifeOptions]=useState<LifeWildlifeOptions>(LIFE_WILDLIFE_OPTIONS);
  const [paused,setPaused]=useState(false);
  const [testerOpen,setTesterOpen]=useState(false);
  const [geometryPreview,setGeometryPreview]=useState<LifeGeometryPreview>("off");
  const [qualityMode,setQualityMode]=useState<LifeQualityMode>("auto");
  const [pauseOffscreen,setPauseOffscreen]=useState(true);
  const [revision,setRevision]=useState(0);
  const preview:LifePreview=mode==="daily"?(dailyPreset==="cycle"?dailySpeed:dailyPreset):
    mode==="seasonal"?(dailyPreset==="cycle"?dailySpeed:dailyPreset):mode==="annual"?annualSpeed:mode==="lunar"?lunarSpeed:mode==="manual"?"date":"auto";
  const seasonChoice=mode==="seasonal"?season:dailySeason;
  const anchoredSeason=(mode==="daily"||mode==="seasonal")&&seasonChoice!=="auto"?seasonChoice:null;
  const playingCycle=Boolean(LIFE_SPEEDS[preview]);
  const layerAvailable=(value:LifeLayer)=>value==="all"||(value==="sky"?LIFE_ENGINE_CONFIG.showSky:value==="mountains"?LIFE_ENGINE_CONFIG.showMountains:value==="sun"?LIFE_ENGINE_CONFIG.showSun:value==="moon"?LIFE_ENGINE_CONFIG.showMoon:value==="stars"?LIFE_ENGINE_CONFIG.showStars:value==="meteor"?LIFE_ENGINE_CONFIG.showMeteor:value==="clouds"?LIFE_ENGINE_CONFIG.showClouds||LIFE_ENGINE_CONFIG.showArtwork:value==="fog"?LIFE_ENGINE_CONFIG.showFog:value==="weather"?LIFE_ENGINE_CONFIG.showWeather:value==="birds"?LIFE_ENGINE_CONFIG.showBirds||LIFE_ENGINE_CONFIG.showArtwork:value==="water-physics"?LIFE_ENGINE_CONFIG.showWaterPhysics:value==="waterfall"?LIFE_ENGINE_CONFIG.showWaterfall||LIFE_ENGINE_CONFIG.showArtwork:value==="river"?LIFE_ENGINE_CONFIG.showRiver||LIFE_ENGINE_CONFIG.showArtwork:value==="ground"?LIFE_ENGINE_CONFIG.showLandscape||LIFE_ENGINE_CONFIG.showArtwork:value==="tree"?LIFE_ENGINE_CONFIG.showBanyan||LIFE_ENGINE_CONFIG.showArtwork:value==="plants"?LIFE_ENGINE_CONFIG.showPlants||LIFE_ENGINE_CONFIG.showArtwork:value==="wildlife"?LIFE_ENGINE_CONFIG.showWildlife:LIFE_ENGINE_CONFIG.showArtwork);
  const restart=()=>{
    const now=Date.now();
    timeline.current={started:now,anchor:now,pausedAt:0};
    if(heroRef.current){LIFE_METEORS.delete(heroRef.current);LIFE_WIND_STATES.delete(heroRef.current);LIFE_BIRD_STATES.delete(heroRef.current);LIFE_WATERFALL_STATES.delete(heroRef.current);LIFE_RIVER_STATES.delete(heroRef.current);LIFE_LANDSCAPE_STATES.delete(heroRef.current);LIFE_BANYAN_STATES.delete(heroRef.current);LIFE_PLANT_STATES.delete(heroRef.current);LIFE_WILDLIFE_STATES.delete(heroRef.current);}
    setPaused(false);setRevision(v=>v+1);
  };
  useLayoutEffect(()=>{
    const hero=heroRef.current;
    if(!hero)return;
    if(!timeline.current.started){
      const now=Date.now();
      timeline.current={started:now,anchor:now,pausedAt:0};
      setSelectedDate(new Date(now+LIFE_OBSERVER.utcOffsetHours*3600000).toISOString().slice(0,10));
    }
    configureLifePerformance(hero,qualityMode,window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const t=timeline.current;
    const year=new Date(t.anchor+LIFE_OBSERVER.utcOffsetHours*3600000).getUTCFullYear();
    const anchor=anchoredSeason?Date.parse(year+"-"+LIFE_SEASON_DATES[anchoredSeason]+"T00:00:00+05:30"):t.anchor;
    paintLife(hero,new Date(t.pausedAt||Date.now()),preview,t.started,anchor,locale,manualMinute/60,LIFE_ENGINE_CONFIG.showText?setMessageIndex:undefined,selectedDate,season,paused,cloudOptions,fogOptions,weatherOptions,windOptions,birdOptions,lightingOptions,environmentOptions,waterOptions,waterfallOptions,riverOptions,landscapeOptions,banyanOptions,plantOptions,wildlifeOptions);
  },[preview,locale,manualMinute,selectedDate,season,paused,layer,anchoredSeason,revision,testerOpen,geometryPreview,qualityMode,pauseOffscreen,cloudOptions,fogOptions,weatherOptions,windOptions,birdOptions,lightingOptions,environmentOptions,waterOptions,waterfallOptions,riverOptions,landscapeOptions,banyanOptions,plantOptions,wildlifeOptions]);

  useEffect(()=>{
    const hero=heroRef.current;
    if(!hero)return;
    let timer:number|undefined,frame=0,last=0,lastFull=0,sampleStart=0,sampleFrames=0,sampleCost=0,disposed=false;
    let onscreen=true;
    const media=window.matchMedia("(prefers-reduced-motion: reduce)");
    const profile=()=>configureLifePerformance(hero,qualityMode,media.matches);
    const running=()=>!disposed&&!paused&&!document.hidden&&(!pauseOffscreen||onscreen);
    const animated=((LIFE_ENGINE_CONFIG.showMeteor&&(layer==="all"||layer==="meteor"))||(LIFE_ENGINE_CONFIG.showClouds&&(layer==="all"||layer==="clouds"))||(LIFE_ENGINE_CONFIG.showFog&&(layer==="all"||layer==="fog"))||(LIFE_ENGINE_CONFIG.showWeather&&(layer==="all"||layer==="weather"))||(LIFE_ENGINE_CONFIG.showBirds&&(layer==="all"||layer==="birds"))||(LIFE_ENGINE_CONFIG.showWaterPhysics&&layer==="water-physics")||(LIFE_ENGINE_CONFIG.showWaterfall&&(layer==="all"||layer==="waterfall"))||(LIFE_ENGINE_CONFIG.showRiver&&(layer==="all"||layer==="river"))||(LIFE_ENGINE_CONFIG.showLandscape&&(layer==="all"||layer==="ground"))||(LIFE_ENGINE_CONFIG.showBanyan&&(layer==="all"||layer==="tree"))||(LIFE_ENGINE_CONFIG.showPlants&&(layer==="all"||layer==="plants"))||(LIFE_ENGINE_CONFIG.showWildlife&&(layer==="all"||layer==="wildlife")));
    const update=()=>{
      const t=timeline.current;
      const year=new Date(t.anchor+LIFE_OBSERVER.utcOffsetHours*3600000).getUTCFullYear();
      const anchor=anchoredSeason?Date.parse(year+"-"+LIFE_SEASON_DATES[anchoredSeason]+"T00:00:00+05:30"):t.anchor;
      paintLife(hero,new Date(t.pausedAt||Date.now()),preview,t.started,anchor,locale,manualMinute/60,LIFE_ENGINE_CONFIG.showText?setMessageIndex:undefined,selectedDate,season,paused,cloudOptions,fogOptions,weatherOptions,windOptions,birdOptions,lightingOptions,environmentOptions,waterOptions,waterfallOptions,riverOptions,landscapeOptions,banyanOptions,plantOptions,wildlifeOptions);
    };

    const drawDynamic=(elapsed:number)=>{
        renderLifeWind(hero,elapsed);
        renderLifeMeteor(hero,elapsed);
        renderLifeClouds(hero,elapsed);
        renderLifeFog(hero,elapsed);
        renderLifeRain(hero,elapsed);
        renderLifeBirds(hero,elapsed);
        renderLifeWater(hero,elapsed);
        renderLifeWaterfall(hero,elapsed);
        renderLifeRiver(hero,elapsed);
        renderLifeLandscape(hero,elapsed);
        renderLifeBanyan(hero,elapsed);
        renderLifePlants(hero,elapsed);
        renderLifeWildlife(hero,elapsed);
    };
    const tick=(time:number)=>{
      if(!running()||media.matches){frame=0;return;}
      const p=lifeRenderProfile(hero),fps=LIFE_QUALITY[p.quality].fps;
      if(lifeFrameDue(time,last,fps)){
        const start=performance.now();
        if(LIFE_SPEEDS[preview]||time-lastFull>=LIFE_ENGINE_CONFIG.updateIntervalMs&&preview==="auto"){
          update();lastFull=time;
        }else drawDynamic(Math.max(0,Date.now()-timeline.current.started));
        const cost=performance.now()-start;
        // Carry the sub-frame remainder to avoid drifting to 30/20 FPS on 60Hz displays.
        const interval=1000/fps;
        last=last===0?time:Math.max(time-interval,last+interval);
        sampleFrames++;sampleCost+=cost;
        const span=time-sampleStart;
        if(span>=1500){
          const measured=sampleFrames*1000/span,average=sampleCost/Math.max(1,sampleFrames);
          if(qualityMode==="auto"){
            p.goodWindows=average<1000/fps*.32&&measured>=fps*.90?p.goodWindows+1:0;
            const next=lifeQualityNext(p.quality,p.ceiling,average,measured,p.goodWindows);
            if(next!==p.quality){p.quality=next;p.goodWindows=0;update();lastFull=time;}
          }
          lifePerformanceDiagnostics(hero,measured,average,"Rendering");
          sampleStart=time;sampleFrames=0;sampleCost=0;
        }
      }
      frame=window.requestAnimationFrame(tick);
    };
    const stop=()=>{window.clearInterval(timer);timer=undefined;window.cancelAnimationFrame(frame);frame=0;};
    const sync=()=>{
      stop();const p=profile();
      hero.classList.toggle("life-paused",!running()||p.reduced);
      if(!running()){lifePerformanceDiagnostics(hero,0,0,paused?"Paused":document.hidden?"Hidden tab":"Offscreen");return;}
      update();last=0;lastFull=performance.now();sampleStart=lastFull;sampleFrames=0;sampleCost=0;
      if(p.reduced){
        // No continuously moving simulated playback when reduced motion is requested.
        lifePerformanceDiagnostics(hero,0,0,"Static");
        if(preview==="auto")timer=window.setInterval(()=>{if(running())update();},LIFE_ENGINE_CONFIG.updateIntervalMs);
      }else if(LIFE_SPEEDS[preview]||animated){
        frame=window.requestAnimationFrame(tick);
      }else{
        lifePerformanceDiagnostics(hero,0,0,"Static layer");
        if(preview==="auto"||LIFE_ENGINE_CONFIG.showArtwork)timer=window.setInterval(()=>{if(running())update();},LIFE_ENGINE_CONFIG.updateIntervalMs);
      }
    };
    const resize=()=>{LIFE_GEOMETRY.delete(hero);profile();if(running())update();};
    const observer=typeof ResizeObserver==="undefined"?null:new ResizeObserver(resize);
    observer?.observe(hero);
    const terrain=hero.querySelector(".life-terrain");if(terrain)observer?.observe(terrain);
    const intersection=typeof IntersectionObserver==="undefined"?null:new IntersectionObserver(entries=>{
      const next=entries[0]?.isIntersecting??true;
      if(onscreen!==next){onscreen=next;if(pauseOffscreen)sync();}
    },{threshold:0});
    intersection?.observe(hero);
    window.addEventListener("resize",resize);document.addEventListener("visibilitychange",sync);media.addEventListener("change",sync);
    sync();
    return ()=>{
      disposed=true;stop();observer?.disconnect();intersection?.disconnect();LIFE_GEOMETRY.delete(hero);
      window.removeEventListener("resize",resize);document.removeEventListener("visibilitychange",sync);media.removeEventListener("change",sync);
    };
  },[preview,locale,manualMinute,selectedDate,season,paused,layer,anchoredSeason,revision,testerOpen,geometryPreview,qualityMode,pauseOffscreen,cloudOptions,fogOptions,weatherOptions,windOptions,birdOptions,lightingOptions,environmentOptions,waterOptions,waterfallOptions,riverOptions,landscapeOptions,banyanOptions,plantOptions,wildlifeOptions]);

  const togglePause=()=>{
    const t=timeline.current,now=Date.now();
    if(paused){t.started+=now-t.pausedAt;t.pausedAt=0;}
    else t.pausedAt=now;
    setPaused(!paused);
  };
  const reset=()=>{
    setMode("auto");setDailyPreset("cycle");setDailySpeed("preview");setAnnualSpeed("year10");setLunarSpeed("lunarMinute");
    setLayer("all");setGeometryPreview("off");setQualityMode("auto");setPauseOffscreen(true);setCloudOptions(LIFE_CLOUD_OPTIONS);setFogOptions(LIFE_FOG_OPTIONS);setWeatherOptions(LIFE_WEATHER_OPTIONS);setWindOptions(LIFE_WIND_OPTIONS);setBirdOptions(LIFE_BIRD_OPTIONS);setLightingOptions(LIFE_LIGHTING_OPTIONS);setEnvironmentOptions(LIFE_ENVIRONMENT_OPTIONS);setWaterOptions(LIFE_WATER_OPTIONS);setWaterfallOptions(LIFE_WATERFALL_OPTIONS);setRiverOptions(LIFE_RIVER_OPTIONS);setLandscapeOptions(LIFE_LANDSCAPE_OPTIONS);setBanyanOptions(LIFE_BANYAN_OPTIONS);setPlantOptions(LIFE_PLANT_OPTIONS);setWildlifeOptions(LIFE_WILDLIFE_OPTIONS);setManualMinute(720);setSeason("spring");setDailySeason("auto");
    setSelectedDate(new Date(Date.now()+LIFE_OBSERVER.utcOffsetHours*3600000).toISOString().slice(0,10));
    restart();
  };

  return (
    <section ref={heroRef} className="hero life-hero" lang={language} data-life-layer={layer} data-life-sky={LIFE_ENGINE_CONFIG.showSky && (layer==="all"||layer==="sky"||layer==="sun"||layer==="moon"||layer==="stars"||layer==="meteor"||layer==="clouds"||layer==="fog"||layer==="weather"||layer==="birds"||layer==="water-physics"||layer==="waterfall"||layer==="river"||layer==="ground"||layer==="tree"||layer==="plants"||layer==="wildlife") ? "on" : "off"}>
      <div className="life-content-layout" aria-hidden={!LIFE_ENGINE_CONFIG.showText}>
        {LIFE_ENGINE_CONFIG.showText && <div className="hero-copy life-content-copy">
          <h1 className="life-heading">{messageIndex !== null ? LIFE_MESSAGES[messageIndex][languageIndex] : LIFE_MESSAGES[6][languageIndex]}</h1>
          <div className="portal-clock">
            <time className="portal-clock-time" lang="en" aria-live="off" />
            <div className="portal-clock-date portal-clock-date-desktop" />
            <div className="portal-clock-date portal-clock-date-mobile" />
          </div>
        </div>}
      </div>
      {LIFE_ENGINE_CONFIG.enableTester && (
        <div className="scene-tester life-preview-overlay life-advanced-tester">
          <button className="life-tester-toggle" type="button" aria-expanded={testerOpen} onClick={()=>setTesterOpen(!testerOpen)}>Scene Tester <span aria-hidden="true">{testerOpen?"▴":"▾"}</span></button>
          {testerOpen && <div className="life-tester-panel">
            <div className="life-tester-status" aria-label="Simulated IST date, time and season">
              <div className="life-tester-status-top"><strong className="life-tester-time">--:--:--</strong><span>{paused?"Paused":mode==="auto"?"Live IST":playingCycle?"Simulating":"Fixed time"}</span></div>
              <div className="life-tester-status-meta"><span className="life-tester-date"/><span className="life-tester-season"/><span className="life-tester-progress"/></div>
            </div>
            <LifeTesterGroup title="Time & Calendar" initialOpen>
            <label>Simulation Mode
              <select value={mode} onChange={event=>{setMode(event.target.value as LifeTesterMode);restart();}}>
                {LIFE_TESTER_MODES.map((value,i)=><option key={value} value={value}>{["Auto — Real IST","Daily — 24 Hours","Seasonal Preview","Annual — Full Calendar Year","Lunar — Moon Cycle","Manual Date & Time"][i]}</option>)}
              </select>
            </label>
            {(mode==="daily"||mode==="seasonal")&&<>
              <label>Season<select value={mode==="seasonal"?season:dailySeason} onChange={e=>{
                const value=e.target.value as LifeSeasonChoice|"auto";
                if(mode==="seasonal"&&value!=="auto")setSeason(value);else setDailySeason(value);
                restart();
              }}>
                {mode==="daily"&&<option value="auto">Auto — Current Season</option>}
                {Object.entries(LIFE_SEASON_LABELS).map(([value,label])=><option key={value} value={value}>{label}</option>)}
              </select></label>
              <fieldset className="life-tester-presets"><legend>Time of Day</legend>
                {LIFE_DAILY_PRESETS.map(([value,label])=><button type="button" key={value} aria-pressed={dailyPreset===value} onClick={()=>{setDailyPreset(value);restart();}}>{label}</button>)}
              </fieldset>
            </>}
            {mode==="manual"&&<label>Date<input type="date" value={selectedDate} onChange={e=>{setSelectedDate(e.target.value);restart();}}/></label>}
            {(mode==="manual"||((mode==="daily"||mode==="seasonal")&&dailyPreset==="manual"))&&<label>Time — {String(Math.floor(manualMinute/60)).padStart(2,"0")}:{String(manualMinute%60).padStart(2,"0")}<input type="range" min="0" max="1439" value={manualMinute} onChange={e=>setManualMinute(Number(e.target.value))}/></label>}
            {mode==="annual"&&<p className="life-tester-note">January 1 – December 31 · Full 24-hour cycles · 365 or 366 days</p>}
            {mode==="lunar"&&<p className="life-tester-note">29.53 days · Sun and Moon follow the same simulation clock.</p>}
            {playingCycle&&<label>Cycle Duration
              <select value={preview} onChange={e=>{
                const value=e.target.value;
                if(!isLifePreview(value))return;
                if(mode==="annual")setAnnualSpeed(value);else if(mode==="lunar")setLunarSpeed(value);else setDailySpeed(value);
                restart();
              }}>{(mode==="annual"?LIFE_TESTER_SPEEDS.annual:mode==="lunar"?LIFE_TESTER_SPEEDS.lunar:LIFE_TESTER_SPEEDS.daily).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
            </label>}
            </LifeTesterGroup>
            <LifeTesterGroup title="Sky & Celestial Objects" initialOpen>
            <label>Scene Layer<select value={layer} onChange={e=>setLayer(e.target.value as LifeLayer)}>{LIFE_LAYERS.map((value,i)=><option key={value} value={value} disabled={!layerAvailable(value)}>{LIFE_TESTER_LAYER_LABELS[i]}{layerAvailable(value)?"":" — Pending"}</option>)}</select></label>
            {LIFE_ENGINE_CONFIG.showLighting&&<>
              <label>Lighting Mode<select value={lightingOptions.custom?"custom":"auto"} onChange={e=>setLightingOptions(current=>({...current,custom:e.target.value==="custom"}))}><option value="auto">Auto — Astronomical</option><option value="custom">Custom</option></select></label>
              <p className="life-tester-note life-tester-lighting">Ambient light — calculating</p>
              {lightingOptions.custom&&<>
                {([["ambient","Ambient Brightness"],["sun","Sunlight Intensity"],["moon","Moonlight Intensity"],["shadow","Shadow Intensity"],["temperature","Color Temperature — Cool to Warm"],["scattering","Atmospheric Scattering"]] as const).map(([key,label])=><label key={key}>{label} — {Math.round(lightingOptions[key]*100)}%<input type="range" min="0" max="100" value={Math.round(lightingOptions[key]*100)} onChange={e=>setLightingOptions(current=>({...current,[key]:Number(e.target.value)/100}))}/></label>)}
                <p className="life-tester-note">50% is neutral. Sun and Moon remain bound to their astronomical visibility.</p>
              </>}
            </>}
            </LifeTesterGroup>
            <LifeTesterGroup title="Weather & Atmosphere">
            {LIFE_ENGINE_CONFIG.showClouds&&(layer==="all"||layer==="clouds")&&<>
              <label>Cloud Weather<select value={cloudOptions.custom?"custom":"auto"} onChange={e=>setCloudOptions(current=>({...current,custom:e.target.value==="custom"}))}><option value="auto">Auto — Seasonal</option><option value="custom">Custom</option></select></label>
              {cloudOptions.custom&&<>
                <label>Cloud Coverage — {Math.round(cloudOptions.coverage*100)}%<input type="range" min="0" max="100" value={Math.round(cloudOptions.coverage*100)} onChange={e=>setCloudOptions(current=>({...current,coverage:Number(e.target.value)/100}))}/></label>
                <label>Local Cloud Wind — {Math.round(cloudOptions.wind*100)}%<input type="range" min="0" max="100" disabled={windOptions.custom} value={Math.round(cloudOptions.wind*100)} onChange={e=>setCloudOptions(current=>({...current,wind:Number(e.target.value)/100}))}/></label>
                <label>Cloud Altitude — {cloudOptions.altitude<0?"Higher":cloudOptions.altitude>0?"Lower":"Normal"}<input type="range" min="-100" max="100" value={Math.round(cloudOptions.altitude*100)} onChange={e=>setCloudOptions(current=>({...current,altitude:Number(e.target.value)/100}))}/></label>
                <label>Cloud Opacity — {Math.round(cloudOptions.opacity*100)}%<input type="range" min="0" max="100" value={Math.round(cloudOptions.opacity*100)} onChange={e=>setCloudOptions(current=>({...current,opacity:Number(e.target.value)/100}))}/></label>
                <label>Cloud Lighting<select value={cloudOptions.lighting} onChange={e=>setCloudOptions(current=>({...current,lighting:e.target.value as LifeCloudOptions["lighting"]}))}><option value="auto">Auto — Astronomical</option><option value="day">Daylight</option><option value="twilight">Twilight</option><option value="night">Moonlit Night</option></select></label>
              </>}
            </>}
            {LIFE_ENGINE_CONFIG.showFog&&(layer==="all"||layer==="fog")&&<>
              <label>Fog & Mist<select value={fogOptions.custom?"custom":"auto"} onChange={e=>setFogOptions(current=>({...current,custom:e.target.value==="custom"}))}><option value="auto">Auto — Seasonal</option><option value="custom">Custom</option></select></label>
              {fogOptions.custom&&<>
                <label>Fog Density — {Math.round(fogOptions.density*100)}%<input type="range" min="0" max="100" value={Math.round(fogOptions.density*100)} onChange={e=>setFogOptions(current=>({...current,density:Number(e.target.value)/100}))}/></label>
                <label>Mist Altitude — {fogOptions.altitude<0?"Higher":fogOptions.altitude>0?"Lower":"Normal"}<input type="range" min="-100" max="100" value={Math.round(fogOptions.altitude*100)} onChange={e=>setFogOptions(current=>({...current,altitude:Number(e.target.value)/100}))}/></label>
                <label>Local Mist Wind — {Math.round(fogOptions.wind*100)}%<input type="range" min="0" max="100" disabled={windOptions.custom} value={Math.round(fogOptions.wind*100)} onChange={e=>setFogOptions(current=>({...current,wind:Number(e.target.value)/100}))}/></label>
                <label>Atmospheric Visibility — {Math.round(fogOptions.visibility*100)}%<input type="range" min="0" max="100" value={Math.round(fogOptions.visibility*100)} onChange={e=>setFogOptions(current=>({...current,visibility:Number(e.target.value)/100}))}/></label>
                <label>Mist Opacity — {Math.round(fogOptions.opacity*100)}%<input type="range" min="0" max="100" value={Math.round(fogOptions.opacity*100)} onChange={e=>setFogOptions(current=>({...current,opacity:Number(e.target.value)/100}))}/></label>
              </>}
            </>}
            {LIFE_ENGINE_CONFIG.showWeather&&<>
              <label>Weather Mode<select value={weatherOptions.custom?"custom":"auto"} onChange={e=>setWeatherOptions(current=>({...current,custom:e.target.value==="custom"}))}><option value="auto">Auto — Seasonal</option><option value="custom">Custom</option></select></label>
              {weatherOptions.custom&&<>
                <label>Weather Type<select value={weatherOptions.type} onChange={e=>setWeatherOptions(current=>({...current,type:e.target.value as LifeWeatherOptions["type"]}))}><option value="clear">Clear</option><option value="cloudy">Cloudy</option><option value="rain">Rain</option><option value="thunderstorm">Thunderstorm</option></select></label>
                {(weatherOptions.type==="rain"||weatherOptions.type==="thunderstorm")&&<label>Rain Intensity — {Math.round(weatherOptions.intensity*100)}%<input type="range" min="0" max="100" value={Math.round(weatherOptions.intensity*100)} onChange={e=>setWeatherOptions(current=>({...current,intensity:Number(e.target.value)/100}))}/></label>}
                <label>Local Rain Wind — {Math.round(weatherOptions.wind*100)}%<input type="range" min="0" max="100" disabled={windOptions.custom} value={Math.round(weatherOptions.wind*100)} onChange={e=>setWeatherOptions(current=>({...current,wind:Number(e.target.value)/100}))}/></label>
                {weatherOptions.type==="thunderstorm"&&<label>Lightning Frequency — {Math.round(weatherOptions.lightning*100)}%<input type="range" min="0" max="100" value={Math.round(weatherOptions.lightning*100)} onChange={e=>setWeatherOptions(current=>({...current,lightning:Number(e.target.value)/100}))}/></label>}
                <label>Weather Visibility — {Math.round(weatherOptions.visibility*100)}%<input type="range" min="0" max="100" value={Math.round(weatherOptions.visibility*100)} onChange={e=>setWeatherOptions(current=>({...current,visibility:Number(e.target.value)/100}))}/></label>
              </>}
            </>}
            {LIFE_ENGINE_CONFIG.showWind&&<>
              <label>Wind Mode<select value={windOptions.custom?"custom":"auto"} onChange={e=>setWindOptions(current=>({...current,custom:e.target.value==="custom"}))}><option value="auto">Auto — Seasonal</option><option value="custom">Custom — Global</option></select></label>
              <p className="life-tester-note life-tester-wind">Wind — calculating</p>
              {windOptions.custom&&<>
                <label>Wind Direction — {windOptions.direction}°<input type="range" min="0" max="360" value={windOptions.direction} onChange={e=>setWindOptions(current=>({...current,direction:Number(e.target.value)}))}/></label>
                <label>Wind Speed — {Math.round(windOptions.speed*100)}%<input type="range" min="0" max="100" value={Math.round(windOptions.speed*100)} onChange={e=>setWindOptions(current=>({...current,speed:Number(e.target.value)/100}))}/></label>
                <label>Gust Strength — {Math.round(windOptions.gust*100)}%<input type="range" min="0" max="100" value={Math.round(windOptions.gust*100)} onChange={e=>setWindOptions(current=>({...current,gust:Number(e.target.value)/100}))}/></label>
                <label>Gust Frequency — {Math.round(windOptions.frequency*100)}%<input type="range" min="0" max="100" value={Math.round(windOptions.frequency*100)} onChange={e=>setWindOptions(current=>({...current,frequency:Number(e.target.value)/100}))}/></label>
                <label>Atmospheric Turbulence — {Math.round(windOptions.turbulence*100)}%<input type="range" min="0" max="100" value={Math.round(windOptions.turbulence*100)} onChange={e=>setWindOptions(current=>({...current,turbulence:Number(e.target.value)/100}))}/></label>
                <p className="life-tester-note">Global wind overrides local cloud, fog and rain wind controls. Direction points toward travel; 90° is east, 270° west.</p>
              </>}
            </>}
            </LifeTesterGroup>
            <LifeTesterGroup title="Seasonal Environment">
            {LIFE_ENGINE_CONFIG.showMountains&&<p className="life-tester-note life-tester-mountains">Mountain artwork — calculating</p>}
            {LIFE_ENGINE_CONFIG.showEnvironment&&<>
              <label>Environment Season<select value={environmentOptions.manual?"manual":"auto"} onChange={e=>setEnvironmentOptions(current=>({...current,manual:e.target.value==="manual"}))}><option value="auto">Auto — Scene Calendar</option><option value="manual">Manual — Environment Only</option></select></label>
              <p className="life-tester-note life-tester-environment">Seasonal environment — calculating</p>
              {environmentOptions.manual?<>
                <label>Environment Profile<select value={environmentOptions.profile} onChange={e=>setEnvironmentOptions(current=>({...current,...lifeEnvironmentPreset(e.target.value as LifeSkySeason)}))}>{LIFE_SEASONS.map(p=><option key={p.name} value={p.name}>{p.name==="post-monsoon"?"Post-monsoon":p.name[0].toUpperCase()+p.name.slice(1)}</option>)}</select></label>
                {([["green","Vegetation Density"],["moisture","Ground Moisture"],["water","Water Level"],["flowers","Flower Density"],["temperature","Temperature — Cool to Hot"]] as const).map(([key,label])=><label key={key}>{label} — {Math.round(environmentOptions[key]*100)}%<input type="range" min="0" max="100" value={Math.round(environmentOptions[key]*100)} onChange={e=>setEnvironmentOptions(current=>({...current,[key]:Number(e.target.value)/100}))}/></label>)}
                <p className="life-tester-note">Manual environment overrides the seasonal palette, not the astronomical date or clock.</p>
              </>:<label>Seasonal Transition Speed — {Math.round(environmentOptions.transition*100)}%<input type="range" min="0" max="100" value={Math.round(environmentOptions.transition*100)} onChange={e=>setEnvironmentOptions(current=>({...current,transition:Number(e.target.value)/100}))}/></label>}
              <p className="life-tester-note">Relative climate values, not live weather measurements. Annual Cycle Duration controls calendar playback speed.</p>
            </>}
            </LifeTesterGroup>
            <LifeTesterGroup title="Water Systems">
            {LIFE_ENGINE_CONFIG.showWaterPhysics&&<>
              <label>Water Mode<select value={waterOptions.custom?"custom":"auto"} onChange={e=>setWaterOptions(current=>({...current,custom:e.target.value==="custom"}))}><option value="auto">Auto — Seasonal</option><option value="custom">Custom</option></select></label>
              <p className="life-tester-note life-tester-water">Water — calculating</p>
              {waterOptions.custom&&<>
                {([["level","Water Level"],["flow","Flow Speed"],["waves","Wave Strength"],["turbulence","Water Turbulence"],["reflection","Reflection Intensity"],["transparency","Water Transparency"],["spray","Spray Intensity"]] as const).map(([key,label])=><label key={key}>{label} — {Math.round(waterOptions[key]*100)}%<input type="range" min="0" max="100" value={Math.round(waterOptions[key]*100)} onChange={e=>setWaterOptions(current=>({...current,[key]:Number(e.target.value)/100}))}/></label>)}
              </>}
              <p className="life-tester-note">Select Water Physics Preview to test the procedural basin, falling water and spray. Final riverbank and waterfall artwork alignment remain pending.</p>
            </>}
            {LIFE_ENGINE_CONFIG.showWaterfall&&(layer==="all"||layer==="waterfall")&&<>
              <label>Waterfall Mode<select value={waterfallOptions.custom?"custom":"auto"} onChange={e=>setWaterfallOptions(current=>({...current,custom:e.target.value==="custom"}))}><option value="auto">Auto — Shared Water Physics</option><option value="custom">Custom</option></select></label>
              <p className="life-tester-note life-tester-waterfall">Waterfall — calculating</p>
              <p className="life-tester-note">Seasonal cliff artwork contains static water. Controls adjust animated highlights, foam, mist and spray; zero intensity stops animation but does not erase the photographed water.</p>
              {waterfallOptions.custom&&<>
                {([["intensity","Waterfall Intensity"],["width","Stream Width"],["speed","Falling Speed"],["transparency","Waterfall Transparency"],["foam","Foam Intensity"],["spray","Spray Density"],["mist","Impact Mist Density"]] as const).map(([key,label])=><label key={key}>{label} — {Math.round(waterfallOptions[key]*100)}%<input type="range" min="0" max="100" value={Math.round(waterfallOptions[key]*100)} onChange={e=>setWaterfallOptions(current=>({...current,[key]:Number(e.target.value)/100}))}/></label>)}
              </>}
              <p className="life-tester-note">Temporary cliff and impact anchors. River impact is connected procedurally; final rock alignment remains pending.</p>
            </>}
            {LIFE_ENGINE_CONFIG.showRiver&&(layer==="all"||layer==="river")&&<>
              <label>River Mode<select value={riverOptions.custom?"custom":"auto"} onChange={e=>setRiverOptions(current=>({...current,custom:e.target.value==="custom"}))}><option value="auto">Auto — Shared Water Physics</option><option value="custom">Custom</option></select></label>
              <p className="life-tester-note life-tester-river">River — calculating</p>
              {riverOptions.custom&&<>
                {([["level","River Water Level"],["speed","Current Speed"],["ripples","Ripple Strength"],["clarity","Water Clarity"],["reflection","River Reflection Intensity"],["turbulence","Riverbank Turbulence"],["foam","Foam Density"]] as const).map(([key,label])=><label key={key}>{label} — {Math.round(riverOptions[key]*100)}%<input type="range" min="0" max="100" value={Math.round(riverOptions[key]*100)} onChange={e=>setRiverOptions(current=>({...current,[key]:Number(e.target.value)/100}))}/></label>)}
              </>}
              <p className="life-tester-note">Temporary bank geometry and stylized landscape reflections; select All Available Layers to see the waterfall connection.</p>
            </>}
            </LifeTesterGroup>
            <LifeTesterGroup title="Landscape & Vegetation">
            {LIFE_ENGINE_CONFIG.showLandscape&&(layer==="all"||layer==="ground")&&<>
              <label>Landscape Mode<select value={landscapeOptions.custom?"custom":"auto"} onChange={e=>setLandscapeOptions(current=>({...current,custom:e.target.value==="custom"}))}><option value="auto">Auto — Seasonal Environment</option><option value="custom">Custom</option></select></label>
              <p className="life-tester-note life-tester-landscape">Landscape — calculating</p>
              {landscapeOptions.custom&&<>
                {([["density","Grass Density"],["height","Grass Height"],["color","Grass Color — Dry to Green"],["moisture","Ground Moisture"],["sensitivity","Wind Sensitivity"],["rocks","Rock Density"],["bank","Riverbank Vegetation"]] as const).map(([key,label])=><label key={key}>{label} — {Math.round(landscapeOptions[key]*100)}%<input type="range" min="0" max="100" value={Math.round(landscapeOptions[key]*100)} onChange={e=>setLandscapeOptions(current=>({...current,[key]:Number(e.target.value)/100}))}/></label>)}
              </>}
              <p className="life-tester-note">Temporary foreground and riverbank contours; final terrain artwork alignment remains pending.</p>
            </>}
            {LIFE_ENGINE_CONFIG.showBanyan&&(layer==="all"||layer==="tree")&&<>
              <label>Tree Mode<select value={banyanOptions.custom?"custom":"auto"} onChange={e=>setBanyanOptions(current=>({...current,custom:e.target.value==="custom"}))}><option value="auto">Auto — Seasonal Environment</option><option value="custom">Custom</option></select></label>
              <p className="life-tester-note life-tester-banyan">Banyan — calculating</p>
              {banyanOptions.custom&&<>
                {([["scale","Tree Scale"],["density","Foliage Density"],["color","Foliage Color — Muted to Green"],["leafMotion","Leaf Movement"],["flex","Branch Flexibility"],["roots","Aerial Root Density"],["moisture","Bark Moisture"],["shadow","Shadow Intensity"]] as const).map(([key,label])=><label key={key}>{label} — {Math.round(banyanOptions[key]*100)}%<input type="range" min="0" max="100" value={Math.round(banyanOptions[key]*100)} onChange={e=>setBanyanOptions(current=>({...current,[key]:Number(e.target.value)/100}))}/></label>)}
              </>}
              <p className="life-tester-note">Evergreen canopy retains a minimum foliage density. Scale and shadow controls are relative; final artwork alignment is pending.</p>
            </>}
            {LIFE_ENGINE_CONFIG.showPlants&&(layer==="all"||layer==="plants")&&<>
              <label>Plant Mode<select value={plantOptions.custom?"custom":"auto"} onChange={e=>setPlantOptions(current=>({...current,custom:e.target.value==="custom"}))}><option value="auto">Auto — Seasonal Environment</option><option value="custom">Custom</option></select></label>
              <p className="life-tester-note life-tester-plants">Plants — calculating</p>
              {plantOptions.custom&&<>
                {([["flowers","Flower Density"],["size","Flower Size"],["bloom","Bloom Intensity"],["plants","Small Plant Density"],["bushes","Bush Density"],["height","Plant Height"],["wind","Plant Wind Sensitivity"],["moisture","Plant Moisture"]] as const).map(([key,label])=><label key={key}>{label} — {Math.round(plantOptions[key]*100)}%<input type="range" min="0" max="100" value={Math.round(plantOptions[key]*100)} onChange={e=>setPlantOptions(current=>({...current,[key]:Number(e.target.value)/100}))}/></label>)}
              </>}
              <p className="life-tester-note">Flower opening depends on daylight and rain; four stylized flower types follow the shared terrain and riverbank.</p>
            </>}
            </LifeTesterGroup>
            <LifeTesterGroup title="Wildlife & Insects">
            {LIFE_ENGINE_CONFIG.showBirds&&(layer==="all"||layer==="birds")&&<>
              <label>Bird Activity<select value={birdOptions.custom?"custom":"auto"} onChange={e=>setBirdOptions(current=>({...current,custom:e.target.value==="custom"}))}><option value="auto">Auto — Seasonal</option><option value="custom">Custom</option></select></label>
              {birdOptions.custom&&<>
                <label>Maximum Bird Count — {birdOptions.count}<input type="range" min="0" max="18" value={birdOptions.count} onChange={e=>setBirdOptions(current=>({...current,count:Number(e.target.value)}))}/></label>
                <label>Flight Speed — {Math.round(birdOptions.speed*100)}%<input type="range" min="0" max="100" value={Math.round(birdOptions.speed*100)} onChange={e=>setBirdOptions(current=>({...current,speed:Number(e.target.value)/100}))}/></label>
                <label>Flight Altitude — {birdOptions.altitude<0?"Higher":birdOptions.altitude>0?"Lower":"Normal"}<input type="range" min="-100" max="100" value={Math.round(birdOptions.altitude*100)} onChange={e=>setBirdOptions(current=>({...current,altitude:Number(e.target.value)/100}))}/></label>
                <label>Flock Formation<select value={birdOptions.formation} onChange={e=>setBirdOptions(current=>({...current,formation:e.target.value as LifeBirdOptions["formation"]}))}><option value="auto">Auto — Varied</option><option value="single">Individual</option><option value="v">V-shaped</option><option value="loose">Loose Flock</option></select></label>
                <label>Appearance Frequency — {Math.round(birdOptions.frequency*100)}%<input type="range" min="0" max="100" value={Math.round(birdOptions.frequency*100)} onChange={e=>setBirdOptions(current=>({...current,frequency:Number(e.target.value)/100}))}/></label>
                <p className="life-tester-note">Birds appear intermittently in daylight and avoid heavy rain. Mobile count is capped at 9.</p>
              </>}
            </>}
            {LIFE_ENGINE_CONFIG.showWildlife&&(layer==="all"||layer==="wildlife")&&<>
              <label>Wildlife Mode<select value={wildlifeOptions.custom?"custom":"auto"} onChange={e=>setWildlifeOptions(current=>({...current,custom:e.target.value==="custom"}))}><option value="auto">Auto — Seasonal Environment</option><option value="custom">Custom</option></select></label>
              <p className="life-tester-note life-tester-wildlife">Wildlife — calculating</p>
              {wildlifeOptions.custom&&<>
                {([["butterflies","Butterfly Density"],["bees","Bee Density"],["dragonflies","Dragonfly Density"],["fireflies","Firefly Density"],["glow","Firefly Glow Intensity"],["fish","Fish Activity"],["speed","Wildlife Movement Speed"],["wind","Wildlife Wind Sensitivity"]] as const).map(([key,label])=><label key={key}>{label} — {Math.round(wildlifeOptions[key]*100)}%<input type="range" min="0" max="100" value={Math.round(wildlifeOptions[key]*100)} onChange={e=>setWildlifeOptions(current=>({...current,[key]:Number(e.target.value)/100}))}/></label>)}
              </>}
              <p className="life-tester-note">Seasonal activity is illustrative. Daylight, night, rain, wind, flowers and river availability still govern visibility in Custom mode. Select All Available Layers to see habitat interactions.</p>
            </>}
            </LifeTesterGroup>
            <LifeTesterGroup title="Scene Geometry">
              <label>Alignment Guides<select value={geometryPreview} onChange={e=>setGeometryPreview(e.target.value as LifeGeometryPreview)}><option value="off">Off</option><option value="anchors">Source, Impact & Tree Anchors</option><option value="full">All Geometry Guides</option></select></label>
              <p className="life-tester-note life-tester-geometry">{geometryPreview==="off"?"Enable guides to inspect the shared responsive geometry.":"Geometry — calculating"}</p>
              <p className="life-tester-note">Yellow: mountain stage · Cyan: riverbank and waterfall · Green: foreground contour · Purple: banyan. These guides are provisional, not final artwork boundaries.</p>
            </LifeTesterGroup>
            <LifeTesterGroup title="Performance & Diagnostics">
              <label>Rendering Quality<select value={qualityMode} onChange={e=>setQualityMode(e.target.value as LifeQualityMode)}><option value="auto">Auto — Adaptive</option>{LIFE_QUALITY_ORDER.map(q=><option key={q} value={q}>{LIFE_QUALITY_LABELS[q]} — {LIFE_QUALITY[q].fps} FPS target</option>)}</select></label>
              <label style={{display:"flex",alignItems:"center",gap:6}}><input type="checkbox" checked={pauseOffscreen} onChange={e=>setPauseOffscreen(e.target.checked)} style={{width:"auto"}}/> Pause When Offscreen</label>
              <p className="life-tester-note life-tester-performance">Performance — sampling</p>
              <p className="life-tester-note">20 enabled V2 engines. Mounted visual layers vary with Scene Layer; fog has two layers. CPU frame time excludes GPU/compositor work. Auto adapts within the device starting profile. Reduced motion overrides quality and stops animated previews; use fixed times to inspect them. Offscreen/hidden suspension preserves the scene clock and catches up on return.</p>
            </LifeTesterGroup>
            {!LIFE_ENGINE_CONFIG.showArtwork&&<p className="life-tester-note">{LIFE_ENGINE_CONFIG.showMountains?"Sky, Mountains, Sun, Moon, Stars, Shooting Star, Clouds, Fog, Weather, Wind, Birds, Lighting, Seasonal Environment, Water Physics, Waterfall, River, Landscape, Banyan, Plants & Wildlife · Shared composition and adaptive rendering enabled · Final artwork alignment and browser validation pending.":LIFE_ENGINE_CONFIG.showSky?"Sky only · Remaining artwork layers are pending.":"Clean scene · Artwork layers will unlock as they are rebuilt."}</p>}
            <div className="life-tester-actions">
              <button type="button" className="life-tester-primary" onClick={togglePause}>{paused?"Resume":"Pause"}</button>
              <button type="button" onClick={restart}>Restart</button>
              <button type="button" onClick={reset}>Reset</button>
            </div>
          </div>}
        </div>
      )}
      {LIFE_ENGINE_CONFIG.showStars && (layer==="all"||layer==="stars") && (
        <div className="life-night-sky life-stars-stage" aria-hidden="true">
          <LifeStarField />
        </div>
      )}
      {LIFE_ENGINE_CONFIG.showMeteor && !LIFE_ENGINE_CONFIG.showArtwork && (layer==="all"||layer==="meteor") && (
        <div className="life-meteor-stage" aria-hidden="true">
          <span className="life-wishing-star" />
        </div>
      )}
      {LIFE_ENGINE_CONFIG.showSun && (layer==="all"||layer==="sun") && (
        <div className="life-celestial-layer life-sun-stage" aria-hidden="true">
          <div className="life-solar-scatter" />
          <div className="life-celestial-disc" data-life-body="solar">
            <span className="life-solar-light-halo" />
            <span className="life-solar-light-corona" />
            <span className="life-solar-light-bloom" />
            <span className="life-solar-photosphere" />
          </div>
        </div>
      )}
      {LIFE_ENGINE_CONFIG.showMoon && (layer==="all"||layer==="moon") && (
        <div className="life-celestial-layer life-moon-stage" aria-hidden="true">
          <div className="life-lunar-scatter" />
          <LifeMoonDisc />
        </div>
      )}
      {LIFE_ENGINE_CONFIG.showClouds && (layer==="all"||layer==="clouds") && <LifeCloudField />}
      {LIFE_ENGINE_CONFIG.showBirds && (layer==="all"||layer==="birds") && <LifeBirdField />}
      {LIFE_ENGINE_CONFIG.showFog && (layer==="all"||layer==="fog") && <LifeFogField depth="rear" />}
      {LIFE_ENGINE_CONFIG.showMountains && (layer==="all"||layer==="mountains") && <LifeMountainField />}
      {LIFE_ENGINE_CONFIG.showWaterfall && (layer==="all"||layer==="waterfall") && <LifeCliffField />}
      {LIFE_ENGINE_CONFIG.showRiver && (layer==="all"||layer==="river") && <LifeRiverField />}
      {LIFE_ENGINE_CONFIG.showWaterfall && (layer==="all"||layer==="waterfall") && <LifeWaterfallField />}
      {LIFE_ENGINE_CONFIG.showLandscape && (layer==="all"||layer==="ground") && <LifeLandscapeField />}
      {LIFE_ENGINE_CONFIG.showBanyan && (layer==="all"||layer==="tree") && <LifeBanyanField />}
      {LIFE_ENGINE_CONFIG.showPlants && (layer==="all"||layer==="plants") && <LifePlantField />}
      {LIFE_ENGINE_CONFIG.showWildlife && (layer==="all"||layer==="wildlife") && <LifeWildlifeField />}
      {LIFE_ENGINE_CONFIG.showFog && (layer==="all"||layer==="fog") && <LifeFogField depth="front" />}
      {LIFE_ENGINE_CONFIG.showArtwork && <LifeArtwork />}
      {LIFE_ENGINE_CONFIG.showWaterPhysics && layer==="water-physics" && <LifeWaterPreview />}
      {LIFE_ENGINE_CONFIG.showWeather && (layer==="all"||layer==="weather") && <LifeRainField />}
      {LIFE_ENGINE_CONFIG.enableTester&&testerOpen&&geometryPreview!=="off"&&<LifeGeometryGuides mode={geometryPreview}/>}
    </section>
  );
}

// Restore the original hero by default; V2 and V3 remain opt-in previews.
const ENABLE_BANYAN_V3_PREVIEW = false;
function banyanEnvironmentAt(date: Date, season: BanyanSeason | "auto") {
  if (season === "auto") return lifeSeason(date);
  return lifeSeason(date, { ...LIFE_ENVIRONMENT_OPTIONS, ...lifeEnvironmentPreset(season), manual: true, profile: season });
}

export function HeroSection() {
  if (ENABLE_BANYAN_V3_PREVIEW) return <BanyanSceneV3 environmentAt={banyanEnvironmentAt} testerEnabled={ENABLE_SCENE_TESTER} />;
  return LIFE_ENGINE_CONFIG.enabled ? <LifeHero /> : <LegacyHeroSection />;
}
