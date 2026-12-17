"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "shivanya-auth";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { adminFetch } from "../../admin/admin-utils";
import "../../../styles/legacy/app/admin/admin.css";

type Page = { total: number; page_size: number; rows: { id: number; title_en: string; slug: string; category__slug: string }[] };
export default function RevisionPage() {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <main className="admin-page">Loading…</main>;
  if (!user || !isAuthenticated) return <main className="admin-page">Access unavailable.</main>;
  return <Targets key={String(user.id)}/>;
}
function Targets() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{key: string; data: Page | null; error: string} | null>(null);
  const key = new URLSearchParams({q: query, page: String(page)}).toString();
  useEffect(() => {
    const controller = new AbortController();
    void adminFetch(API_URL + "/staff/revision-targets/?" + key, {signal: controller.signal, cache: "no-store"}).then(async response => {
      if (!response.ok) throw new Error("Revision access unavailable.");
      const data: Page = await response.json();
      if (!controller.signal.aborted) setResult({key, data, error: ""});
    }).catch(error => { if (!controller.signal.aborted) setResult({key, data: null, error: String(error)}); });
    return () => controller.abort();
  }, [key]);
  const current = result?.key === key ? result : null;
  return <main className="admin-page"><div className="admin-shell"><header className="admin-topbar"><div><h1>Propose Revision</h1><p>Only permitted posts are listed. Live content stays unchanged until administrator publication.</p></div><Link href="/staff" className="admin-secondary-button">Back</Link></header><section className="admin-post-panel"><form className="admin-filters" onSubmit={event => { event.preventDefault(); setQuery(search.trim()); setPage(1); }}><input aria-label="Search posts" placeholder="Search by title or slug" maxLength={200} value={search} onChange={event => setSearch(event.target.value)}/><button type="submit" className="admin-secondary-button">Search</button></form>
  {!current ? <p>Loading posts…</p> : current.error ? <p role="alert">{current.error}</p> : current.data && <><div className="admin-table-wrap"><table className="admin-post-table"><thead><tr><th>Post</th><th>Category</th><th>Action</th></tr></thead><tbody>{current.data.rows.map(row => <tr key={row.id}><td>{row.title_en}</td><td>{row.category__slug}</td><td><Link className="admin-secondary-button" href={"/staff/submissions?target=" + row.id}>Propose edit</Link></td></tr>)}</tbody></table></div><div className="admin-table-footer"><span>{current.data.total} posts</span><div className="admin-pagination"><button disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Previous</button><span>Page {page}</span><button disabled={page * current.data.page_size >= current.data.total} onClick={() => setPage(value => value + 1)}>Next</button></div></div></>}
  </section></div></main>;
}
