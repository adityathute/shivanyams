import { ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { ArrowLeftIcon } from "shivanya-ui";
import { ManagementBone } from "@/components/admin/ManagementPageSkeleton";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";
import { recordTitle, type RecordKey } from "./statistics-navigation";
import { RECORD_COLUMNS, RECORD_FILTERS, type Column } from "./statistics-record-config";
import "./statistics.css";

export function RecordMobileSkeleton({columns,count=6}:{columns:Column[];count?:number}){
  const preview=columns.filter((_,i)=>i<3||(i===columns.length-1&&i>=3));
  return <div role="status" aria-label="Loading records">{Array.from({length:count},(_,i)=><article className="statistics-mobile-record" key={i} aria-hidden="true">
    <div className="statistics-mobile-record-head"><div><small>{columns[0].label}</small><ManagementBone width="85%" height="14px"/></div><ManagementBone width="72px" height="28px"/></div>
    <dl>{preview.slice(1).map(column=><div key={column.label}><dt>{column.label}</dt><dd><ManagementBone width="70%"/></dd></div>)}</dl>
  </article>)}</div>;
}

export function StatisticsRecordPageSkeleton({metric}:{metric:RecordKey}){
  const title=recordTitle(metric), columns=RECORD_COLUMNS[metric];
  return <main className="admin-page statistics-workspace" aria-busy="true" aria-label={"Loading "+title}><div className="admin-shell"><div className="statistics-dashboard statistics-record-workspace">
    <header className="admin-topbar statistics-header management-compact-header"><div><span className="admin-eyebrow">DETAILED RECORDS</span><h1>{title}</h1><p>Administrator-only statistics records.</p></div><div className="statistics-controls statistics-record-controls" aria-hidden="true"><span className="admin-secondary-button management-icon-back"><ArrowLeftIcon size={16}/><span>Back to Statistics</span></span><ManagementBone width="180px" height="34px"/>{metric!=="auth-accounts"&&<ManagementBone width="130px" height="34px"/>}</div></header>
    <div className="statistics-stack">
      <section className="statistics-record-summary"><div><small>Matching records</small><ManagementBone width="48px" height="24px"/></div><div><small>Total in this scope</small><ManagementBone width="48px" height="24px"/></div><p><ManagementBone width="140px"/></p><span className="admin-refresh-button statistics-refresh" aria-hidden="true"><RefreshGlyph size={16}/></span></section>
      <div className="statistics-record-filters" aria-hidden="true"><ManagementSearch className="statistics-search-field" label="Search records" disabled placeholder="Search records"/>{[...RECORD_FILTERS[metric].map(filter=>filter.label),"Sort by"].map(label=><label key={label}><span>{label}</span><ManagementBone height="40px"/></label>)}<div className="statistics-filter-actions"><ManagementBone width="54px" height="40px"/><ManagementBone width="54px" height="40px"/></div></div>
      <section className="statistics-record-panel" aria-label="Loading records"><div className="statistics-table-scroll"><table className="statistics-table statistics-detail-table"><thead><tr>{columns.map(column=><th scope="col" key={column.label}>{column.label}</th>)}<th scope="col">Details</th></tr></thead><tbody>{Array.from({length:6},(_,i)=><tr className="statistics-record-skeleton" key={i} aria-hidden="true">{columns.map(column=><td key={column.label}><span className="statistics-record-placeholder"/></td>)}<td><span className="statistics-record-placeholder"/></td></tr>)}</tbody></table></div><div className="statistics-mobile-records"><RecordMobileSkeleton columns={columns}/></div><div className="admin-table-footer statistics-pagination" aria-hidden="true"><ManagementBone width="120px"/><div className="admin-pagination"><ManagementBone width="90px" height="34px"/><ManagementPaginationNav disabled/></div></div></section>
    </div>
  </div></div></main>;
}
