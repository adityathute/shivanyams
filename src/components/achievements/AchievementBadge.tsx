"use client";

import { useId } from "react";

const palettes = {
  bronze: { light:"#f5d7b2", middle:"#d59a60", dark:"#955023", edge:"#733d20", face:"#9d6037", rank:1 },
  silver: { light:"#f5f8fc", middle:"#c4cfdb", dark:"#8494a9", edge:"#637387", face:"#78889e", rank:2 },
  gold: { light:"#fff0b0", middle:"#ffcf57", dark:"#b58113", edge:"#91630b", face:"#ac7c13", rank:3 },
  platinum: { light:"#e4fffa", middle:"#bcece8", dark:"#478b95", edge:"#326773", face:"#387d87", rank:4 },
  diamond: { light:"#e2f5ff", middle:"#a7d9ff", dark:"#496bd1", edge:"#3653a7", face:"#4566b9", rank:5 },
  legendary: { light:"#f8dcff", middle:"#d9b5ff", dark:"#793bb6", edge:"#5a278c", face:"#743ab0", rank:6 },
} as const;

export function AchievementBadge({value,locked=false}:{value:number;locked?:boolean}) {
  const tier = value >= 1000000 ? "legendary" : value >= 100000 ? "diamond" : value >= 50000 ? "platinum" : value >= 10000 ? "gold" : value >= 1000 ? "silver" : "bronze";
  const metal = palettes[tier];
  const id = useId();
  const rim = id+"-rim";
  const face = id+"-face";
  const trophy = id+"-trophy";
  const frame = metal.rank === 6 ? "M70 4 88 12 105 10 114 25 130 34 129 52 137 69 127 86 125 104 108 112 96 127 77 124 70 130 53 123 35 126 24 112 8 103 9 85 3 68 11 51 10 34 27 25 35 10 53 12Z" : "M70 5 116 23 133 68 115 112 70 128 25 112 7 68 24 23Z";
  return <span className="achievement-medal" data-tier={tier} data-locked={locked} role="img" aria-label={locked ? tier+" upcoming milestone" : tier+" milestone"}>
    <svg viewBox="0 0 140 156" width="60" height="67" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={rim} x1="0%" y1="0%" x2="90%" y2="100%"><stop stopColor={metal.light}/><stop offset=".38" stopColor={metal.middle}/><stop offset=".72" stopColor={metal.dark}/><stop offset="1" stopColor={metal.light}/></linearGradient>
        <radialGradient id={face} cx="35%" cy="25%" r="85%"><stop stopColor={metal.dark}/><stop offset="1" stopColor={metal.edge}/></radialGradient>
        <linearGradient id={trophy} x1="0%" y1="0%" x2="100%" y2="85%"><stop stopColor="#fff"/><stop offset=".35" stopColor={metal.light}/><stop offset=".72" stopColor={metal.middle}/><stop offset="1" stopColor={metal.dark}/></linearGradient>
      </defs>
      <path d="M39 99 30 150 62 136 70 117 78 136 110 150 101 99Z" fill={metal.edge}/>
      <path d="M41 102 35 142 61 130 70 111 79 130 105 142 99 102Z" fill={`url(#${rim})`} stroke={metal.dark} strokeWidth="1"/>
      {metal.rank>=5?<path d={frame} fill={`url(#${rim})`} stroke={metal.edge} strokeWidth="2"/>:<circle cx="70" cy="67" r="61" fill={`url(#${rim})`} stroke={metal.edge} strokeWidth="2"/>}
      <circle cx="70" cy="67" r="51" fill={`url(#${face})`} stroke={metal.light} strokeWidth="2"/>
      <circle cx="70" cy="67" r="46" fill="none" stroke={metal.middle} strokeWidth="1.2" opacity=".85"/>
      {metal.rank>=3&&<g fill="none" stroke={metal.middle} strokeWidth="2" strokeLinecap="round"><path d="M33 48Q20 75 43 94M107 48Q120 75 97 94"/><path d="m27 57 8 6m-10 5 9 5m-5 5 10 4m74-25-8 6m10 5-9 5m5 5-10 4"/></g>}
      <g fill="none" stroke={metal.light} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><path d="M47 45H34V55Q34 73 51 74M93 45H106V55Q106 73 89 74"/></g>
      <g fill={`url(#${trophy})`} stroke={metal.light} strokeWidth="1.5" strokeLinejoin="round"><path d="M46 39H94V59Q94 82 70 86Q46 82 46 59Z"/><path d="M66 85H74V97H86V104H54V97H66Z"/></g>
      <path d="M70 47 73 55 82 55 75 61 78 69 70 64 62 69 65 61 58 55 67 55Z" fill={metal.edge}/>
      {metal.rank>=4&&<g fill={metal.light}><path d="M29 20 32 27 39 30 32 33 29 40 26 33 19 30 26 27Z"/><path d="M111 20 114 27 121 30 114 33 111 40 108 33 101 30 108 27Z"/></g>}
      {metal.rank===6&&<path d="M70 10 74 19 84 20 77 27 79 37 70 32 61 37 63 27 56 20 66 19Z" fill={metal.light} stroke={metal.edge}/>}
    </svg>
  </span>;
}
