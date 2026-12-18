import { ChevronDownIcon } from "shivanya-ui";
import { AchievementBadge } from "./AchievementBadge";
import { day, fmt, type Metric } from "./achievement-types";
export function AchievementProgress({metric}:{metric:Metric}) {
  const {value,next}=metric;
  const progress=metric.enabled&&value!==null&&next!==null&&next>0?Math.min(100,Math.max(0,value/next*100)):null;
  return <article className="achievement-progress-card">
    <div className="achievement-card-heading"><AchievementBadge value={next??metric.highest_unlocked??metric.first} locked={metric.highest_unlocked===null||next!==null}/><div><small>{metric.category}</small><h3>{metric.title}</h3></div></div>
    <strong className="achievement-number">{fmt(value)}</strong>
    <p>{!metric.enabled?"New milestones paused":value===null?"Not measured yet":next===null?"No further supported integer threshold":"Next milestone: "+fmt(next)}</p>
    {progress!==null&&<><progress aria-label={metric.title+" progress"} value={progress} max={100}/><div className="achievement-progress-caption"><span>{progress.toFixed(1)}%</span><span>{fmt(Math.max(0,next!-value!))} remaining</span></div></>}
    <small>Highest unlocked: {metric.highest_unlocked===null?"None yet":fmt(metric.highest_unlocked)}</small>
    <small>Measured: {day(metric.measured_at)}</small>
    <details><summary><span>Measurement evidence</span><ChevronDownIcon size={14}/></summary><p>{metric.evidence}</p></details>
  </article>;
}
