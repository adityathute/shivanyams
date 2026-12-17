export function AchievementBadge({value,locked=false}:{value:number;locked?:boolean}) {
  const tier = value >= 1000000 ? "legendary" : value >= 100000 ? "diamond" : value >= 50000 ? "platinum" : value >= 10000 ? "gold" : value >= 1000 ? "silver" : "bronze";
  return <span className="achievement-medal" data-tier={tier} data-locked={locked} aria-label={locked ? "Upcoming milestone" : tier + " milestone"}>
    <svg viewBox="0 0 64 72" width="60" height="67" aria-hidden="true"><path d="M21 42 15 68 32 59 49 68 43 42" fill="currentColor" opacity=".55"/><circle cx="32" cy="30" r="27" fill="currentColor" opacity=".17"/><circle cx="32" cy="30" r="22" fill="currentColor"/><path d="M23 18h18v9c0 7-4 11-9 11s-9-4-9-11zM23 21h-7v5c0 5 4 8 8 8m17-13h7v5c0 5-4 8-8 8M32 38v6m-7 0h14" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
  </span>;
}
