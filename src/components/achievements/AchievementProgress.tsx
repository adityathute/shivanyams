import { ChevronDownIcon } from "shivanya-ui";
import { AchievementBadge } from "./AchievementBadge";
import { day, fmt, type Metric } from "./achievement-types";

export function AchievementProgress({metric}:{metric:Metric}) {
  const {value,next,highest_unlocked:earned}=metric;
  const progress=metric.enabled&&value!==null&&next!==null&&next>0?Math.min(100,Math.max(0,value/next*100)):null;
  const state=!metric.enabled?"Paused":value===null?"Not measured":next===null?"No further target":"In progress";
  const tone=!metric.enabled?"orange":value===null?"gray":next===null?"green":"purple";
  return <article className="achievement-progress-card">
    <div className="achievement-card-heading"><div><small>{metric.category}</small><h3>{metric.title}</h3></div><span className="achievement-metric-state" data-tone={tone}>{state}</span></div>
    <div className="achievement-metric-values">
      <div data-tone="green">{earned!==null?<AchievementBadge value={earned}/>:<span className="achievement-medal-empty" aria-hidden="true">—</span>}<strong>{earned===null?"None yet":fmt(earned)}</strong><small>Unlocked</small></div>
      <div data-tone="blue"><strong>{fmt(value)}</strong><small>Current</small></div>
      <div data-tone="purple">{next!==null?<AchievementBadge value={next} locked/>:<span className="achievement-medal-empty" aria-hidden="true">—</span>}<strong>{next===null?"—":fmt(next)}</strong><small>Next target</small></div>
    </div>
    {progress!==null?<><progress aria-label={metric.title+" progress"} value={progress} max={100}/><div className="achievement-progress-caption"><span data-tone="purple">{progress.toFixed(1)}%</span><span>{fmt(Math.max(0,next!-value!))} left</span></div></>:<p className="achievement-progress-unavailable">{!metric.enabled?"New milestones paused":value===null?"Awaiting verified measurement":"No further supported integer threshold"}</p>}
    <details><summary><span>Measurement details</span><ChevronDownIcon size={14}/></summary><small>Measured: {day(metric.measured_at)}</small><p>{metric.evidence}</p></details>
  </article>;
}
