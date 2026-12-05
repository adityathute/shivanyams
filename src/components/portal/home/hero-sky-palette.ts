/*
 * File Location: shivanyams/src/components/portal/home/hero-sky-palette.ts
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: b1bf707cc8c63e7999de3087162a933b66dd02a5
 * Cleanup Status: Clean
 * Cleanup Info: Pure sky palette interpolation; no DOM or animation dependencies.
 */
const PALETTES = {
  predawn: ["#24325A","#31406C","#43537F","#5D6C93","#7E84A9","#A594BB","#D0B1C3","#F1D9C9"],
  sunrise: ["#5B6EAF","#7185C2","#8E9AD1","#B09FD2","#D8A4C2","#EDB28F","#F8C676","#FFF1C9"],
  morning: ["#72AEE9","#87BAEF","#9FC8F3","#B8D6F7","#CFE3FA","#E1EDFC","#EEF5FE","#FAFDFF"],
  noon: ["#4C9FE8","#63ADEB","#7DBCF1","#99CDF6","#B7DDF9","#D4EBFC","#EAF6FE","#F8FDFF"],
  afternoon: ["#5E9FDA","#75AFDF","#8EC0E7","#A9D0EC","#C2DDF0","#D9E7F0","#EDEFEA","#FAF7EF"],
  golden: ["#7F90C7","#989DD0","#B5A4D0","#D5ACC0","#E9B191","#F5BD7D","#FAD18A","#FFE8B8"],
  sunset: ["#8F84C7","#A58ED0","#C29BCF","#DFA9C3","#EDB18F","#F6BE7C","#FBD58F","#FFF0C8"],
  bluehour: ["#233A73","#314A83","#446097","#6174A8","#857EB3","#AB93C0","#D3B2C9","#F0D9D3"],
  night: ["#081222","#0C1830","#12223E","#18304E","#213D5D","#2B486B","#35527A","#415C87"],
} as const;
export type SkyPhase = keyof typeof PALETTES;
const SEASONS = {
  spring: [1.02,1.01,1],
  summer: [1.08,1.02,3],
  monsoon: [.74,.89,-2],
  autumn: [.98,.98,3],
  winter: [.90,.98,-3],
} as const;
export type SkySeason = keyof typeof SEASONS;
export const SKY_PHASE_HOURS: Record<SkyPhase, number> = {
  predawn: 4.75, sunrise: 6, morning: 8.5, noon: 12,
  afternoon: 15, golden: 17, sunset: 18, bluehour: 19, night: 23,
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => { const t = clamp(n); return t*t*(3-2*t); };
function rgb(hex: string) {
  const n = parseInt(hex.slice(1),16);
  return [n >> 16 & 255,n >> 8 & 255,n & 255];
}
function blend(a: string,b: string,t: number) {
  const x = rgb(a), y = rgb(b);
  return x.map((n,i) => n+(y[i]-n)*t);
}
function seasonFor(date: Date): SkySeason {
  const m = date.getMonth()+1;
  return m <= 2 || m === 12 ? "winter" : m === 3 ? "spring" : m <= 5 ? "summer" : m <= 9 ? "monsoon" : "autumn";
}
export function buildSkyPalette(date: Date, altitude: number | undefined, hourAngle: number | undefined, phaseOverride?: SkyPhase, seasonOverride?: SkySeason) {
  const season = seasonOverride ?? seasonFor(date);
  const [sat,light,warm] = SEASONS[season];
  const hour = date.getHours()+date.getMinutes()/60;
  const rising = hourAngle === undefined ? hour < 12 : hourAngle < 0;
  // Solar altitude drives the twilight bands; daytime clock/angle differentiates morning and afternoon.
  const a = altitude ?? (hour < 5 || hour >= 20 ? -20 : hour < 6 || hour >= 19 ? -7 : hour < 7 || hour >= 18 ? 0 : 35);
  const anchors: [number,SkyPhase][] = rising
    ? [[-18,"night"],[-10,"predawn"],[-1,"sunrise"],[12,"morning"],[48,"noon"]]
    : [[-18,"night"],[-6,"bluehour"],[0,"sunset"],[9,"golden"],[28,"afternoon"],[65,"noon"]];
  let lower = anchors[0], upper = anchors[0];
  for (const item of anchors) { upper = item; if (a <= item[0]) break; lower = item; }
  const t = upper[0] === lower[0] ? 0 : smooth((a-lower[0])/(upper[0]-lower[0]));
  const first = phaseOverride ?? lower[1], second = phaseOverride ?? upper[1];
  const day = Math.round((Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())-Date.UTC(date.getFullYear(),0,1))/86400000)+1;
  const seed = Math.sin((day+date.getFullYear()*17)*.173)*3;
  const colors = PALETTES[first].map((hex,i) => {
    const values = blend(hex,PALETTES[second][i],t);
    const avg = values.reduce((sum,n)=>sum+n,0)/3;
    const tint = warm+seed;
    return "rgb("+values.map((n,j)=>Math.round(Math.max(0,Math.min(255,(avg+(n-avg)*sat)*light+tint*(j===0?1:j===1?.3:-.7))))).join(",")+")";
  });
  const warmth = (phase: SkyPhase) => ["sunrise","golden","sunset"].includes(phase) ? .35 : phase === "predawn" || phase === "bluehour" ? .12 : .03;
  return { colors, season, phase: phaseOverride ?? (t < .5 ? first : second), glow: (warmth(first)*(1-t)+warmth(second)*t)*(season === "monsoon"?.55:1), glowX: rising?18:82 };
}
