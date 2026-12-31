import { ChevronRightIcon, Table } from "shivanya-ui";
import { ManagementAutoTable } from "@/components/admin/ManagementAutoTable";
import { AchievementBadge } from "./AchievementBadge";
import { day, fmt, type Milestone } from "./achievement-types";

export const ACHIEVEMENT_HISTORY_COLUMNS=["Milestone","Unlocked","Date","Elapsed days","Status","Action"] as const;
export function AchievementTimeline({rows,labels,onOpen}:{rows:Milestone[];labels:Record<string,string>;onOpen:(record:Milestone)=>void}) {
  return <div className="achievement-history-table"><ManagementAutoTable label="Verified achievement history"><Table.Head><Table.Row>{ACHIEVEMENT_HISTORY_COLUMNS.map(title=><Table.HeaderCell key={title}>{title}</Table.HeaderCell>)}</Table.Row></Table.Head><Table.Body>{rows.map(record=><Table.Row key={record.id}>
    <Table.Cell><div className="achievement-history-milestone"><AchievementBadge value={record.threshold}/><strong>{labels[record.metric]??record.metric}</strong></div></Table.Cell>
    <Table.Cell data-column="number"><strong data-tone="green">{fmt(record.threshold)}</strong></Table.Cell>
    <Table.Cell><strong>{day(record.achieved_date??record.observed_at)}</strong><small>{record.achieved_date?"Retained crossing":"First observed"}</small></Table.Cell>
    <Table.Cell data-column="number">{fmt(record.elapsed_days)}<small>From retained tracking start</small></Table.Cell>
    <Table.Cell><span data-tone={record.historical?"gray":"green"}>{record.historical?"Historical":"Unlocked"}</span></Table.Cell>
    <Table.Cell><button type="button" className="admin-secondary-button achievement-details-button" aria-label={"View achievement: "+(labels[record.metric]??record.metric)+" "+fmt(record.threshold)} title="View achievement details" onClick={()=>onOpen(record)}><span>Details</span><ChevronRightIcon size={16}/></button></Table.Cell>
  </Table.Row>)}</Table.Body></ManagementAutoTable></div>;
}
