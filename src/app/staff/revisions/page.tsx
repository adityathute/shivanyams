"use client";
import { ManagementPageSize, ManagementPaginationNav } from "@/components/admin/ManagementPagination";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, SearchIcon, HistoryIcon, EditIcon, ChevronLeftIcon, ChevronRightIcon } from "shivanya-ui";
import { PostTableSkeleton } from "../../../components/admin/PostManagementTable";
import { StaffRevisionsSkeleton } from "../../../components/admin/StaffRouteSkeletons";
import { StaffCategoryBadge } from "../../../components/staff/StaffPostBadges";
import "../../../styles/legacy/app/staff/staff-submissions.css";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { adminFetch } from "../../admin/admin-utils";
import "../../../styles/legacy/app/admin/admin.css";

type Page = { total: number; page_size: number; rows: { id: number; title_en: string; slug: string; category__slug: string }[] };
export default function RevisionPage() {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <StaffRevisionsSkeleton/>;
  if (!user || !isAuthenticated) return <main className="admin-page">Access unavailable.</main>;
  return <Targets key={String(user.id)}/>;
}
function Targets() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize,setPageSize]=useState(15);
  const [revision,setRevision]=useState(0);
  const [result, setResult] = useState<{key: string; data: Page | null; error: string} | null>(null);
  const key = new URLSearchParams({q: query, page: String(page), page_size:String(pageSize)}).toString();
  useEffect(() => {
    const controller = new AbortController();
    void adminFetch(API_URL + "/staff/revision-targets/?" + key, {signal: controller.signal, cache: "no-store"}).then(async response => {
      if (!response.ok) throw new Error("Revision access unavailable.");
      const data: Page = await response.json();
      if (!controller.signal.aborted) setResult({key:key+":"+revision, data, error: ""});
    }).catch(error => { if (!controller.signal.aborted) setResult({key:key+":"+revision, data: null, error: String(error)}); });
    return () => controller.abort();
  }, [key,revision]);
  const current = result?.key === key+":"+revision ? result : null;
  return <main className="admin-page staff-submissions staff-revisions"><div className="admin-shell">
    <header className="admin-topbar"><div><span className="admin-eyebrow">SHIVANYAMS</span><h1>Propose Revision</h1><p>Only permitted posts are listed. Live content stays unchanged until administrator publication.</p></div><div className="admin-top-actions"><Link href="/staff" className="admin-secondary-button management-back-button"><ArrowLeftIcon size={16}/><span className="management-back-full">Back to Manage Site</span><span className="management-back-short">Back</span></Link><button type="button" className="admin-secondary-button" disabled={!current} onClick={()=>setRevision(value=>value+1)}><RefreshGlyph size={16} spinning={!current}/><span>Refresh</span></button></div></header>
    <section className="admin-post-panel">
      <div className="submission-toolbar">
        <div className="submission-toolbar-heading"><div><h2><HistoryIcon size={18}/> Revision targets</h2><p>{current?.data?current.data.total+" matching posts":"Find a post to propose an update."}</p></div></div>
        <form className="revision-search" onSubmit={event=>{event.preventDefault();setQuery(search.trim());setPage(1);}}>
          <ManagementSearch label="Search posts" placeholder="Search by title or slug" maxLength={200} value={search} onValueChange={value=>setSearch(value)}/>
          <button type="submit" className="admin-secondary-button"><SearchIcon size={16}/><span>Search</span></button>
          <button type="button" className="admin-secondary-button" disabled={!search&&!query} onClick={()=>{setSearch("");setQuery("");setPage(1);}}>Reset</button>
        </form>
      </div>
      {!current?<PostTableSkeleton staff variant="revisions" actions={1}/>:current.error?<div className="admin-error revision-error" role="alert">{current.error}</div>:current.data&&<>
        {current.data.rows.length===0?<div className="admin-empty submission-empty"><HistoryIcon size={30}/><strong>No matching posts</strong><p>Try another search or check your assigned categories and editing permissions.</p></div>:<div className="admin-table-wrap submission-table-wrap" role="region" aria-label="Revision targets" tabIndex={0}><table className="admin-post-table admin-post-table-stable admin-management-table staff-compact-management-table"><thead><tr><th scope="col">Post</th><th scope="col">Category</th><th scope="col">Action</th></tr></thead><tbody>{current.data.rows.map(row=><tr key={row.id}><td><div className="admin-post-select-row"><div><strong>{row.title_en}</strong><small>/{row.slug}</small></div></div></td><td><StaffCategoryBadge category={row.category__slug}/></td><td><div className="admin-row-actions"><Link href={"/staff/editor?target="+row.id+"&back="+encodeURIComponent("/staff")}><EditIcon size={14}/><span>Propose edit</span></Link></div></td></tr>)}</tbody></table></div>}
        <div className="admin-table-footer"><span>{current.data.total?(page-1)*current.data.page_size+1:0}–{Math.min(page*current.data.page_size,current.data.total)} of {current.data.total} results</span><div className="admin-pagination"><ManagementPageSize value={pageSize} options={[10,15,25,30,50,100]} onChange={size=>{setPageSize(size);setPage(1);}}/><ManagementPaginationNav page={page} pages={Math.max(1,Math.ceil(current.data.total/current.data.page_size))} onPage={setPage}/></div></div>
      </>}
    </section></div></main>;
}
