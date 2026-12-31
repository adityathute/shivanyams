import { ChevronDownIcon, Table } from "shivanya-ui";
import { ManagementAutoTable } from "@/components/admin/ManagementAutoTable";
import { day, fmt, type Report } from "./achievement-types";
const columns=["Metric","Previous","Latest","Elapsed","Daily rate","Estimated next"];
function Crossing({value,date,tone}:{value:number;date:string;tone:string}){
 return <><strong data-tone={tone}>{fmt(value)}</strong><small>{day(date)}</small></>;
}
export function AchievementGrowth({rows,labels}:{rows:Report["growth"];labels:Record<string,string>}){
 return <div className="achievement-growth-content">
 <div className="achievement-growth-table"><ManagementAutoTable label="Milestone growth comparison"><Table.Head><Table.Row>{columns.map(title=><Table.HeaderCell key={title}>{title}</Table.HeaderCell>)}</Table.Row></Table.Head><Table.Body>{rows.map(item=><Table.Row key={item.metric}>
 <Table.Cell><strong className="achievement-table-text">{labels[item.metric]??item.metric}</strong></Table.Cell>
 <Table.Cell><Crossing value={item.previous.threshold} date={item.previous.achieved_date} tone="gray"/></Table.Cell>
 <Table.Cell><Crossing value={item.latest.threshold} date={item.latest.achieved_date} tone="green"/></Table.Cell>
 <Table.Cell data-column="number">{fmt(item.days_between)} days</Table.Cell>
 <Table.Cell data-column="number"><strong data-tone="blue">{fmt(item.rate_per_day)}{item.rate_per_day!==null?"/day":""}</strong></Table.Cell>
 <Table.Cell><strong data-tone="purple">{day(item.estimated_next_date)}</strong></Table.Cell>
 </Table.Row>)}</Table.Body></ManagementAutoTable></div>
 <div className="achievement-growth-mobile">{rows.map(item=><article key={item.metric}><h3>{labels[item.metric]??item.metric}</h3><div className="achievement-growth-pair"><div><small>Previous</small><Crossing value={item.previous.threshold} date={item.previous.achieved_date} tone="gray"/></div><span aria-hidden="true">→</span><div><small>Latest</small><Crossing value={item.latest.threshold} date={item.latest.achieved_date} tone="green"/></div></div><div className="achievement-growth-pair achievement-growth-rate"><div><small>Elapsed</small><strong>{fmt(item.days_between)} days</strong></div><div><small>Daily rate</small><strong data-tone="blue">{fmt(item.rate_per_day)}{item.rate_per_day!==null?"/day":""}</strong></div></div><div className="achievement-growth-estimate"><small>Estimated next milestone</small><strong data-tone="purple">{day(item.estimated_next_date)}</strong></div></article>)}</div>
 <details className="achievement-growth-evidence"><summary>How estimates are calculated<ChevronDownIcon size={16}/></summary><p>Estimates use retained milestone crossing dates and historical growth rates. Actual achievement dates may differ; unknown dates remain unavailable.</p>{rows.map(item=><div key={item.metric}><strong>{labels[item.metric]??item.metric}</strong><p>{item.forecast_basis}</p></div>)}</details>
 </div>;
}
