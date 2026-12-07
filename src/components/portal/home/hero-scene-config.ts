/*
 * File Location: shivanyams/src/components/portal/home/hero-scene-config.ts
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: 0cc22f0da8bc564fcbd3406eb191843ea945b387
 * Cleanup Status: Clean
 * Cleanup Info: Shared scene boundaries and development-only preview configuration for server head bootstrap and client hero. No UI components or CSS selectors. Module encapsulation: SCENE_BOUNDARIES are now private; implementation and internal references unchanged. No UI/CSS changes; local verification pending.
 */
export type SceneTime = "dawn" | "day" | "sunset" | "night";
export type PreviewTime = SceneTime | "auto";

const SCENE_BOUNDARIES = [5, 7, 18, 19] as const;
export const ENABLE_SCENE_TESTER = process.env.NODE_ENV === "development";
export const SCENE_PREVIEW_STORAGE_KEY = "shivanyams-hero-scene-preview";
export const SCENE_PREVIEWS: readonly PreviewTime[] = ["auto", "dawn", "day", "sunset", "night"];

export function getSceneTime(): SceneTime {
  const hour = new Date().getHours();
  const [dawn, day, sunset, night] = SCENE_BOUNDARIES;
  return hour >= dawn && hour < day ? "dawn"
    : hour >= day && hour < sunset ? "day"
      : hour >= sunset && hour < night ? "sunset" : "night";
}

// Executed by the browser's HTML parser in the server-rendered root head.
// All interpolated values are trusted constants, never user-supplied strings.
export const HOME_SCENE_BOOTSTRAP = `(function(){var h=new Date().getHours(),b=${JSON.stringify(SCENE_BOUNDARIES)},s=h>=b[0]&&h<b[1]?"dawn":h>=b[1]&&h<b[2]?"day":h>=b[2]&&h<b[3]?"sunset":"night";if(${ENABLE_SCENE_TESTER}){try{var p=localStorage.getItem(${JSON.stringify(SCENE_PREVIEW_STORAGE_KEY)});if(p&&p!=="auto"&&${JSON.stringify(SCENE_PREVIEWS)}.indexOf(p)!==-1)s=p;}catch{}}document.documentElement.setAttribute("data-home-scene",s);})();`;
