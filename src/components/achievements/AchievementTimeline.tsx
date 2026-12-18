import { ChevronRightIcon } from "shivanya-ui";
import { AchievementBadge } from "./AchievementBadge";
import { day, fmt, type Milestone } from "./achievement-types";
export function AchievementTimeline({rows,labels,onOpen}:{rows:Milestone[];labels:Record<string,string>;onOpen:(record:Milestone)=>void}) {
  return <div className="achievement-timeline">{rows.map(record=><button type="button" className="achievement-history-row" key={record.id} onClick={()=>onOpen(record)}>
    <AchievementBadge value={record.threshold}/><span><strong>{fmt(record.threshold)} · {labels[record.metric]??record.metric}</strong><small>{record.achieved_date?"Retained crossing: "+day(record.achieved_date):"First observed: "+day(record.observed_at)}</small><small>{record.elapsed_days===null?"Exact elapsed time unavailable":fmt(record.elapsed_days)+" calendar days from retained tracking start"}</small></span><span className="achievement-history-state">{record.historical?"Historical":"Unlocked"}</span><ChevronRightIcon size={16}/>
  </button>)}</div>;
}
