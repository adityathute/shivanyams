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
// A single deterministic clock-based palette is used before paint and after hydration.
// Keep this function self-contained so the trusted head bootstrap can call the same code.
function resolvePalette(date: Date, palettes: typeof PALETTES, seasons: typeof SEASONS, phaseHours: typeof SKY_PHASE_HOURS, phaseOverride?: SkyPhase, seasonOverride?: SkySeason) {
  const month = date.getMonth() + 1;
  const season = seasonOverride ?? (month <= 2 || month === 12 ? "winter" : month === 3 ? "spring" : month <= 5 ? "summer" : month <= 9 ? "monsoon" : "autumn");
  const [sat, light, warm] = seasons[season];
  const hour = date.getHours() + date.getMinutes() / 60;
  const day = Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 1)) / 86400000) + 1;
  const seed = Math.sin((day + date.getFullYear() * 17) * .173) * 3;
  // Seasonal daylight shifts are approximate for Maharashtra; the celestial engine remains independent.
  const shift = Math.cos((day - 172) * 2 * Math.PI / 365) * .55;
  const anchors: [number, SkyPhase][] = [[-1,"night"], [phaseHours.predawn-shift,"predawn"], [phaseHours.sunrise-shift,"sunrise"], [phaseHours.morning-shift/2,"morning"], [12,"noon"], [15,"afternoon"], [phaseHours.golden+shift,"golden"], [phaseHours.sunset+shift,"sunset"], [phaseHours.bluehour+shift,"bluehour"], [23,"night"], [24,"night"]];
  let lower = anchors[0], upper = anchors[0];
  for (const item of anchors) { upper = item; if (hour <= item[0]) break; lower = item; }
  const fraction = upper[0] === lower[0] ? 0 : Math.max(0, Math.min(1, (hour-lower[0])/(upper[0]-lower[0])));
  const t = fraction*fraction*(3-2*fraction);
  const first = phaseOverride ?? lower[1], second = phaseOverride ?? upper[1];
  const rgb = (hex: string) => { const n = parseInt(hex.slice(1),16); return [n >> 16 & 255,n >> 8 & 255,n & 255]; };
  const colors = palettes[first].map((hex,i) => {
    const x = rgb(hex), y = rgb(palettes[second][i]);
    const values = x.map((n,j)=>n+(y[j]-n)*t);
    const avg = values.reduce((sum,n)=>sum+n,0)/3;
    const tint = warm+seed;
    return "rgb("+values.map((n,j)=>Math.round(Math.max(0,Math.min(255,(avg+(n-avg)*sat)*light+tint*(j===0?1:j===1?.3:-.7))))).join(",")+")";
  });
  const warmth = (phase: SkyPhase) => ["sunrise","golden","sunset"].includes(phase) ? .35 : phase === "predawn" || phase === "bluehour" ? .12 : .03;
  const glow = (warmth(first)*(1-t)+warmth(second)*t)*(season === "monsoon"?.55:1);
  const glowX = phaseOverride ? (["predawn","sunrise","morning"].includes(phaseOverride)?18:82) : 18+64*Math.max(0,Math.min(1,(hour-6)/12));
  // Brightness, saturation, contrast, sepia, cool tint, warm tint, house light.
  const lighting: Record<SkyPhase, readonly number[]> = {
    predawn: [.48,.70,.94,.12,.32,.02,.80],
    sunrise: [.83,.92,.98,.19,.05,.20,.22],
    morning: [.97,1,1,.04,0,.07,0],
    noon: [1,1,1,0,0,0,0],
    afternoon: [.98,.98,1,.05,0,.05,0],
    golden: [.91,1,1,.23,0,.22,.08],
    sunset: [.75,.88,.99,.25,.06,.24,.45],
    bluehour: [.49,.72,.94,.08,.28,.03,.82],
    night: [.34,.65,.96,.08,.44,0,1],
  };
  const names = ["brightness","saturation","contrast","sepia","cool","warm","house"];
  const landscape = Object.fromEntries(names.map((name,i) => {
    let value = lighting[first][i]*(1-t)+lighting[second][i]*t;
    if (name === "brightness" && season === "monsoon") value *= .93;
    if (name === "saturation" && season === "monsoon") value *= .92;
    return [name, Math.round(value*1000)/1000];
  }));
  // Cloud light follows the same interpolation as sky and terrain.
  const cloudColors: Record<SkyPhase, readonly string[]> = {
    predawn: ["#a5abc9","#7885ad","#52638a"],
    sunrise: ["#ffe7c8","#f6bdab","#b795b1"],
    morning: ["#ffffff","#e6f0fa","#bfd1e3"],
    noon: ["#ffffff","#eef5fb","#bbcee0"],
    afternoon: ["#fffaf0","#e6e9ed","#b1c1d4"],
    golden: ["#ffe9bb","#f5c192","#bd9caa"],
    sunset: ["#ffdbb3","#eaa393","#a68aa9"],
    bluehour: ["#a5a9ce","#7788af","#4f6189"],
    night: ["#6c86ad","#455b81","#283c5c"],
  };
  const cloudLight = cloudColors[first].map((hex,i) => {
    const x = rgb(hex), y = rgb(cloudColors[second][i]);
    return "rgb("+x.map((n,j) => {
      const value = n+(y[j]-n)*t;
      const seasonalTint = { spring:[1.01,1,.99], summer:[1.02,1,.97], monsoon:[.73,.79,.85], autumn:[1.03,.99,.94], winter:[.94,.98,1.03] };
      return Math.round(Math.max(0, Math.min(255, value * seasonalTint[season][j])));
    }).join(",")+")";
  });
  const cover = { spring:.53, summer:.34, monsoon:.91, autumn:.48, winter:.39 };
  const dailyWave = Math.sin(day*.13 + date.getFullYear())*.08 + Math.cos(day*.37)*.07;
  const coverage = Math.max(.13, Math.min(.99, cover[season] + dailyWave));
  const cloudOpacity = Math.round((.28 + landscape.brightness*.47)*1000)/1000;
  return { clouds: { coverage, daySeed: date.getFullYear()*366+day, highlight:cloudLight[0], middle:cloudLight[1], shadow:cloudLight[2], opacity:cloudOpacity }, landscape, colors, season, phase: phaseOverride ?? (t < .5 ? first : second), glow: Math.round(glow*1000)/1000, glowX: Math.round(glowX*10)/10 };
}
export function buildSkyPalette(date: Date, phaseOverride?: SkyPhase, seasonOverride?: SkySeason) {
  return resolvePalette(date, PALETTES, SEASONS, SKY_PHASE_HOURS, phaseOverride, seasonOverride);
}
export const SKY_PALETTE_BOOTSTRAP = `(function(){var d=new Date(),p=document.documentElement.getAttribute("data-home-scene"),o=null;if(${process.env.NODE_ENV === "development"}){try{var v=localStorage.getItem("shivanyams-hero-scene-preview");o={dawn:"sunrise",day:"noon",sunset:"sunset",night:"night"}[v]||null;var q=JSON.parse(localStorage.getItem("shivanyams-sky-tester-v2")||"{}");if(q.date&&Number.isFinite(new Date(q.date).getTime()))d=new Date(q.date);if(["predawn","sunrise","morning","noon","afternoon","golden","sunset","bluehour","night"].includes(q.phase))o=q.phase;var z=["spring","summer","monsoon","autumn","winter"].includes(q.season)?q.season:undefined;}catch{}}var a=(${resolvePalette.toString()})(d,${JSON.stringify(PALETTES)},${JSON.stringify(SEASONS)},${JSON.stringify(SKY_PHASE_HOURS)},o,z);a.colors.forEach(function(c,i){document.documentElement.style.setProperty("--initial-sky-v2-"+i,c)});document.documentElement.style.setProperty("--initial-sky-v2-glow",a.glow);document.documentElement.style.setProperty("--initial-sky-v2-glow-x",a.glowX+"%");Object.keys(a.landscape).forEach(function(k){document.documentElement.style.setProperty("--initial-landscape-"+k,a.landscape[k])});var dark=a.landscape.brightness<.68;document.documentElement.style.setProperty("--initial-scene-copy-color",dark?"#f2f7ff":"#143252");document.documentElement.style.setProperty("--initial-scene-copy-muted",dark?"#c0d0e5":"#36546f");document.documentElement.style.setProperty("--initial-scene-copy-accent",dark?"#9bc5ff":"#075be8");})();`;
