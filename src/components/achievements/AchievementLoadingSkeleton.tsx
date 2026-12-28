import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { ArrowLeftIcon } from "shivanya-ui";
import { RefreshGlyph } from "../admin/RefreshGlyph";
import "../../styles/legacy/app/admin/admin.css";
import "./achievements.css";

function Line({ size = "medium" }: { size?: "short" | "medium" | "long" | "full" | "title" | "number" | "control" | "medal" | "hero-medal" | "progress" }) {
  return <span className={`admin-post-placeholder achievement-placeholder achievement-placeholder--${size}`} />;
}

export function AchievementLoadingSkeleton({ fullPage = false, admin = false, showWebsiteRefresh = admin }: { fullPage?: boolean; admin?: boolean; showWebsiteRefresh?: boolean }) {
  const content = (
    <div className="achievement-loading-content admin-post-skeleton" role="status" aria-label="Loading achievements" aria-busy="true">
      <div aria-hidden="true" className="achievement-loading-panels">
        <section className="admin-post-panel achievement-hero"><div className="admin-panel-heading achievement-overview-heading"><h2>Achievement overview</h2><div className="achievement-overview-actions"><button type="button" disabled className="admin-secondary-button"><RefreshGlyph size={16} spinning/><span>Reload</span></button>{showWebsiteRefresh&&<button type="button" disabled className="admin-primary-button"><RefreshGlyph size={16}/><span>Refresh website totals</span></button>}</div></div>
          <div className="achievement-hero-highlight">
            <Line size="hero-medal" />
            <div className="achievement-loading-lines"><Line size="short" /><Line size="title" /><Line size="long" /></div>
          </div>
          <div className="achievement-summary">
            {Array.from({ length: 5 }, (_, i) => <div key={i}><Line size="medium" /><Line size="number" /></div>)}
          </div>
        </section>
        <section className="admin-post-panel">
          <div className="admin-panel-heading">
            <div className="achievement-loading-lines"><Line size="title" /><Line size="medium" /></div>
          </div>
          <div className="achievement-filters">
            <ManagementSearch label="Search milestones" placeholder="Search milestones..." disabled/>{Array.from({ length: 3 }, (_, i) => <Line key={i} size="control" />)}
          </div>
          <div className="achievement-grid achievement-loading-grid">
            {Array.from({ length: 8 }, (_, i) => <div key={i} className="achievement-progress-card">
              <div className="achievement-card-heading"><Line size="medal" /><div className="achievement-loading-lines"><Line size="short" /><Line size="full" /></div></div>
              <Line size="number" /><Line size="medium" /><Line size="progress" /><Line size="long" /><Line size="medium" /><Line size="short" />
            </div>)}
          </div>
        </section>
        <section className="admin-post-panel">
          <div className="admin-panel-heading"><div className="achievement-loading-lines"><Line size="title" /></div><Line size="short" /></div>
          <div className="achievement-history-toolbar">
            <div className="achievement-history-exports"><Line size="control" /><Line size="control" /></div>
            <div className="achievement-loading-month"><Line size="control" /></div>
          </div>
          <div className="achievement-timeline">
            {Array.from({ length: 3 }, (_, i) => <div className="achievement-history-row achievement-loading-row" key={i}>
              <Line size="medal" /><div className="achievement-loading-lines"><Line size="long" /><Line size="medium" /></div><Line size="short" />
            </div>)}
          </div>
          <div className="admin-table-footer"><span>— results</span><div className="admin-pagination"><ManagementPageSize value={15} options={[10,15,25,30,50,100]} disabled onChange={()=>{}}/><ManagementPaginationNav disabled/></div></div>
        </section>
        <section className="admin-post-panel"><div className="admin-panel-heading"><div className="achievement-loading-lines"><Line size="title" /><Line size="medium" /></div><div className="achievement-loading-month"><Line size="control" /></div></div></section>
      </div>
    </div>
  );
  if (!fullPage) return content;
  return (
    <main className={`admin-page${admin ? " statistics-workspace" : ""}`}>
      <div className="admin-shell">
        <div className="achievements-workspace">
          <header className={"admin-topbar admin-post-skeleton achievement-loading-header"+(admin?" management-compact-header":"")} aria-hidden="true">
            {admin?<div><span className="admin-eyebrow">SHIVANYAMS · GROW TOGETHER</span><h1>Achievements</h1><p>Celebrate verified milestones and work towards the next goal.</p></div>:<div className="achievement-loading-lines"><Line size="short" /><Line size="title" /><Line size="long" /></div>}
            <div className="admin-top-actions">
              {admin?<><span className="admin-secondary-button management-icon-back"><ArrowLeftIcon size={16}/><span>Back to dashboard</span></span></>:Array.from({ length: 2 }, (_, i) => <Line key={i} size="control" />)}
            </div>
          </header>
          {admin && <nav className="achievement-tabs admin-post-skeleton achievement-loading-tabs" aria-hidden="true">
            {Array.from({ length: 3 }, (_, i) => <Line key={i} size="control" />)}
          </nav>}
          {admin && <section className="admin-post-panel admin-post-skeleton" aria-hidden="true"><div className="admin-panel-heading"><div className="achievement-loading-lines"><Line size="title" /></div><div className="achievement-loading-month"><Line size="control" /></div></div></section>}
          {content}
        </div>
      </div>
    </main>
  );
}
