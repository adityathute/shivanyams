/* File Location: shivanyams/src/app/admin/notifications/[id]/page.tsx
 * Repository baseline: 869edbae8b80d9376ad1c972f6521c147b1aa1d8
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Manual editorial review, validation and JSON download; existing import UI reused.
 */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { AdminLoadingSkeleton } from "../../../../components/admin/AdminLoadingSkeleton";
import { ImportPostButton } from "../../../../components/admin/PostTransfer";
import { API_URL } from "../../../../components/portal/category/CategoryGrid";
import { adminFetch } from "../../admin-utils";
import "../../../../styles/legacy/app/admin/admin.css";

type Notice = { id: number; title: string; source_url: string; possible_categories: string[]; amendment_signals: string[]; previous_title: string; matching_suggestions: Record<string, { possible_update_targets: { post_id: number; slug: string }[]; related_workflow_posts: { post_id: number; slug: string }[] }> };
type Draft = { package: { document: { category: string; post: { slug: string } }; review: unknown }; validation: { mode: string; target_id: number | null } };
const initial = JSON.stringify({ category: "jobs", translations: { en: { title: "" }, mr: { title: "" }, hi: { title: "" } }, evidence: [{ field: "title_en", quote: "", page: null }, { field: "title_mr", quote: "", page: null }, { field: "title_hi", quote: "", page: null }] }, null, 2);

export default function NotificationReviewPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useAuth();
  const router = useRouter();
  const isAdmin = user?.roles?.includes("admin") === true;
  const [notice, setNotice] = useState<Notice | null>(null);
  const [editorial, setEditorial] = useState(initial);
  const [mode, setMode] = useState("create");
  const [target, setTarget] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const endpoint = API_URL + "/admin/content-notifications/" + encodeURIComponent(id) + "/review/";

  useEffect(() => { if (!loading && !isAdmin) router.replace("/"); }, [loading, isAdmin, router]);
  useEffect(() => {
    if (!isAdmin) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await adminFetch(endpoint, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error();
        const data: Notice = await response.json();
        if (!controller.signal.aborted) setNotice(data);
      } catch { if (!controller.signal.aborted) setError("Unable to load notice."); }
    }
    void load();
    return () => controller.abort();
  }, [isAdmin, endpoint]);

  async function validate() {
    setBusy(true); setError(""); setDraft(null);
    try {
      const response = await adminFetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ editorial: JSON.parse(editorial), mode, target_id: mode === "update" ? Number(target) : null }) });
      const data = await response.json();
      if (!response.ok) throw new Error(JSON.stringify(data));
      setDraft(data as Draft);
    } catch (err) { setError(err instanceof Error ? err.message : "Validation failed."); }
    finally { setBusy(false); }
  }

  function download() {
    if (!draft) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(draft.package.document, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = draft.package.document.post.slug + ".json";
    anchor.click(); URL.revokeObjectURL(url);
  }

  if (loading) return <AdminLoadingSkeleton fullPage />;
  if (!isAdmin) return null;
  return <main className="admin-page"><div className="admin-shell">
    <header className="admin-topbar"><div><span className="admin-eyebrow">CONTENT AUTOMATION</span><h1>Review notification JSON</h1><p>{notice?.title}</p></div><Link className="admin-secondary-button" href="/admin/notifications">Back to inbox</Link></header>
    {error && <div className="admin-error" role="alert">{error}</div>}
    {!notice && !error && <AdminLoadingSkeleton />}
    {notice && <section className="admin-post-panel">
      <p><a href={notice.source_url} target="_blank" rel="noopener noreferrer">Open original source</a> · Categories: {notice.possible_categories.join(", ")}</p>
      {notice.amendment_signals.length > 0 && <p>Possible amendment: {notice.amendment_signals.join(", ")}</p>}
      {notice.previous_title && <p>Previous notice title: {notice.previous_title}</p>}
      {Object.entries(notice.matching_suggestions).map(([category, match]) => <div key={category}><strong>{category} — possible matches (review required)</strong>{match.possible_update_targets.map(row => <p key={row.post_id}>Update candidate: #{row.post_id} · {row.slug}</p>)}{match.related_workflow_posts.map(row => <p key={row.post_id}>Related post: #{row.post_id} · {row.slug}</p>)}</div>)}
      <p>Supply verified editorial text and page references. Translation and factual accuracy require manual review. Validation does not save any post.</p>
      <div className="admin-filters">
        <select aria-label="Import mode" disabled={busy} value={mode} onChange={event => { setMode(event.target.value); setDraft(null); }}><option value="create">New draft</option><option value="update">Existing post update</option></select>
        {mode === "update" && <input aria-label="Existing post ID" type="number" min={1} value={target} disabled={busy} onChange={event => { setTarget(event.target.value); setDraft(null); }} />}
      </div>
      <label htmlFor="notification-editorial">Editorial input JSON</label>
      <textarea id="notification-editorial" rows={20} cols={60} disabled={busy} value={editorial} onChange={event => { setEditorial(event.target.value); setDraft(null); }} />
      <button className="admin-secondary-button" type="button" disabled={busy} onClick={() => void validate()}>{busy ? "Validating..." : "Generate and validate JSON"}</button>
      {draft && <div><h2>Validated draft preview</h2><p>Schema and serializer checks passed. This is not factual verification or publication approval.</p>
        <textarea aria-label="Draft JSON preview" readOnly rows={16} cols={60} value={JSON.stringify(draft.package.document, null, 2)} />
        <div className="admin-top-actions"><button type="button" className="admin-secondary-button" onClick={download}>Download JSON</button>
        <ImportPostButton key={draft.package.document.post.slug + ":" + draft.validation.target_id} initialCategory={draft.package.document.category} singleCreate={draft.validation.mode === "create"} target={draft.validation.target_id === null ? undefined : { id: draft.validation.target_id, category: draft.package.document.category }} />
        </div><p>Download and select the JSON in the existing import dialog. Recheck the import preview before saving.</p>
      </div>}
    </section>}
  </div></main>;
}
