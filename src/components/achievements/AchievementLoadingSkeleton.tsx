import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { ArrowLeftIcon, Table, ChevronDownIcon, ChartBarIcon, SettingsIcon, GlobeIcon, UsersIcon, UserIcon, ShieldCheckIcon, BellIcon, SparklesIcon } from "shivanya-ui";
import { ManagementAutoTable } from "@/components/admin/ManagementAutoTable";
import { ACHIEVEMENT_HISTORY_COLUMNS } from "./AchievementTimeline";
import { RefreshGlyph } from "../admin/RefreshGlyph";
import "../../styles/legacy/app/admin/admin.css";
import "@/components/admin/ManagementSegmentedTabs.css";
import "./achievements.css";

function Line({ size = "medium" }: { size?: "short" | "medium" | "long" | "full" | "title" | "number" | "control" | "medal" | "hero-medal" | "progress" }) {
  return <span className={`admin-post-placeholder achievement-placeholder achievement-placeholder--${size}`} />;
}

export function AchievementLoadingSkeleton({ fullPage = false, admin = false, showWebsiteRefresh = admin }: { fullPage?: boolean; admin?: boolean; showWebsiteRefresh?: boolean }) {
  const content = (
    <div className="achievement-loading-content admin-post-skeleton" role="status" aria-label="Loading achievements" aria-busy="true">
      <div aria-hidden="true" className="achievement-loading-panels">
        <section className="admin-post-panel achievement-hero"><div className="admin-panel-heading achievement-overview-heading"><div className="achievement-overview-copy"><h2>Achievement overview</h2><Line size="short"/></div><div className="achievement-overview-actions">{showWebsiteRefresh?<button type="button" disabled className="admin-primary-button achievement-refresh-website"><RefreshGlyph size={16} spinning/><span className="achievement-refresh-label"><span className="achievement-refresh-desktop">Refresh website totals</span><span className="achievement-refresh-mobile">Refresh</span></span></button>:<button type="button" disabled className="admin-secondary-button achievement-reload"><RefreshGlyph size={16} spinning/><span className="achievement-refresh-label">Reload</span></button>}</div></div>
          <div className="achievement-summary">
            {[{title:"Unlocked",tone:"green",Icon:ShieldCheckIcon},{title:"Unread",tone:"red",Icon:BellIcon},{title:"Measured metrics",tone:"blue",Icon:ChartBarIcon},{title:"Next targets",tone:"purple",Icon:SparklesIcon}].map(({title,tone,Icon})=><div key={title} data-tone={tone}><Icon size={19}/><small>{title}</small><Line size="number"/></div>)}
          </div>
        </section>
        <section className="admin-post-panel achievement-latest"><Line size="hero-medal"/><div className="achievement-loading-lines"><Line size="short"/><Line size="title"/><Line size="long"/></div></section>
        <section className="admin-post-panel">
          <div className="admin-panel-heading">
            <div className="achievement-loading-lines"><Line size="title" /><Line size="medium" /></div>
          </div>
          <div className="achievement-filters">
            <ManagementSearch label="Search milestones" placeholder="Search milestones..." disabled onSearch={()=>{}}/>{Array.from({ length: 2 }, (_, i) => <Line key={i} size="control" />)}
          </div>
          <div className="achievement-grid achievement-loading-grid">
            {Array.from({ length: 8 }, (_, i) => <div key={i} className="achievement-progress-card">
              <div className="achievement-card-heading"><div className="achievement-loading-lines"><Line size="short" /><Line size="full" /></div></div>
              <div className="achievement-metric-values">{Array.from({length:3},(_,j)=><div key={j}><Line size="number"/><Line size="short"/></div>)}</div><Line size="progress"/><Line size="long"/><Line size="medium"/>
            </div>)}
          </div>
        </section>
        <section className="admin-post-panel achievement-history-panel achievement-history-loading">
          <div className="admin-panel-heading"><h2>Achievement history</h2><button type="button" disabled className="admin-secondary-button achievement-expand">Show history<ChevronDownIcon size={16}/></button></div>
          <div className="achievement-history-toolbar">
            <div className="achievement-history-exports"><Line size="control" /><Line size="control" /></div>
            <div className="achievement-loading-month"><Line size="control" /></div>
          </div>
          <div className="achievement-history-table"><ManagementAutoTable label="Loading achievement history" loading><Table.Head><Table.Row>{ACHIEVEMENT_HISTORY_COLUMNS.map(title=><Table.HeaderCell key={title}>{title}</Table.HeaderCell>)}</Table.Row></Table.Head><Table.Body>{Array.from({length:3},(_,i)=><Table.Row key={i}>{ACHIEVEMENT_HISTORY_COLUMNS.map((title,j)=><Table.Cell key={title}><Line size={j===0?"long":"short"}/></Table.Cell>)}</Table.Row>)}</Table.Body></ManagementAutoTable></div>
          <div className="admin-table-footer"><span>— results</span><div className="admin-pagination"><ManagementPageSize value={15} options={[10,15,25,30,50,100]} disabled onChange={()=>{}}/><ManagementPaginationNav disabled/></div></div>
        </section>
        <section className="admin-post-panel"><div className="admin-panel-heading"><div><h2 className="achievement-section-title"><ChartBarIcon size={17}/> Milestone growth speed</h2><p>Progress rate and estimated milestones</p></div><button type="button" disabled className="admin-secondary-button achievement-expand">Show growth<ChevronDownIcon size={16}/></button></div></section>
        <section className="admin-post-panel"><div className="admin-panel-heading"><div><h2>Achievement calendar</h2><Line size="medium"/></div><button type="button" disabled className="admin-secondary-button achievement-expand">Show calendar<ChevronDownIcon size={16}/></button></div></section>
      </div>
    </div>
  );
  if (!fullPage) return content;
  return (
    <main className={`admin-page${admin ? " statistics-workspace" : ""}`}>
      <div className="admin-shell">
        <div className="achievements-workspace achievement-compact-dashboard">
          <header className={"admin-topbar admin-post-skeleton achievement-loading-header"+(admin?" management-compact-header":"")} aria-hidden="true">
            {admin?<div><span className="admin-eyebrow">SHIVANYAMS · GROW TOGETHER</span><h1>Achievements</h1><p>Celebrate progress. Reach your next milestone.</p></div>:<div className="achievement-loading-lines"><Line size="short" /><Line size="title" /><Line size="long" /></div>}
            <div className="admin-top-actions">
              {admin?<><span className="admin-secondary-button management-icon-back"><ArrowLeftIcon size={16}/><span>Back to dashboard</span></span></>:Array.from({ length: 2 }, (_, i) => <Line key={i} size="control" />)}
            </div>
          </header>
          {admin && <nav className="management-segmented-tabs achievement-scope-tabs admin-post-skeleton achievement-loading-tabs" aria-hidden="true">
            {[{title:"Website",short:"Website",Icon:GlobeIcon},{title:"Team",short:"Team",Icon:UsersIcon},{title:"Personal / Staff",short:"Personal",Icon:UserIcon}].map(({title,short,Icon},i)=><button key={title} type="button" disabled aria-pressed={i===0}><Icon size={16}/><span className="segment-label-full">{title}</span><span className="segment-label-short">{short}</span></button>)}
          </nav>}
          {content}
          {admin && <section className="admin-post-panel admin-post-skeleton" aria-hidden="true"><div className="admin-panel-heading"><div><h2 className="achievement-section-title"><SettingsIcon size={17}/> Administrator settings and corrections</h2><p>Manage achievement rules and corrections</p></div><button type="button" disabled className="admin-secondary-button achievement-settings-toggle">Manage achievements<ChevronDownIcon size={16}/></button></div></section>}
        </div>
      </div>
    </main>
  );
}
