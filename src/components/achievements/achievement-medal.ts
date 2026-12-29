export const achievementPalettes = {
  bronze: { light:"#f5d7b2", middle:"#d59a60", dark:"#955023", edge:"#733d20", face:"#9d6037", rank:1 },
  silver: { light:"#f5f8fc", middle:"#c4cfdb", dark:"#8494a9", edge:"#637387", face:"#78889e", rank:2 },
  gold: { light:"#fff0b0", middle:"#ffcf57", dark:"#b58113", edge:"#91630b", face:"#ac7c13", rank:3 },
  platinum: { light:"#e4fffa", middle:"#bcece8", dark:"#478b95", edge:"#326773", face:"#387d87", rank:4 },
  diamond: { light:"#e2f5ff", middle:"#a7d9ff", dark:"#496bd1", edge:"#3653a7", face:"#4566b9", rank:5 },
  legendary: { light:"#f8dcff", middle:"#d9b5ff", dark:"#793bb6", edge:"#5a278c", face:"#743ab0", rank:6 },
} as const;

export function achievementTier(value:number){return value >= 1000000 ? "legendary" : value >= 100000 ? "diamond" : value >= 50000 ? "platinum" : value >= 10000 ? "gold" : value >= 1000 ? "silver" : "bronze";}
export function achievementTierLabel(value:number){const tier=achievementTier(value);return tier[0].toUpperCase()+tier.slice(1);}
