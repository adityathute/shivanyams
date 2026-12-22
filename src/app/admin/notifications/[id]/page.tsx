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
import { ArrowLeftIcon, ConfirmDialog } from "shivanya-ui";
import { AdminLoadingSkeleton } from "../../../../components/admin/AdminLoadingSkeleton";
import { ImportPostButton } from "../../../../components/admin/PostTransfer";
import { API_URL } from "../../../../components/portal/category/CategoryGrid";
import { adminFetch } from "../../admin-utils";
import "../../../../styles/legacy/app/admin/admin.css";

type Notice = { document_type: string; pdf_error: string; pdf_checked_at: string | null; pdf_changed_at: string | null; pdf_pages: { page: number; text: string }[]; ai_configured: boolean; id: number; title: string; source_url: string; possible_categories: string[]; amendment_signals: string[]; previous_title: string; matching_suggestions: Record<string, { possible_update_targets: { post_id: number; slug: string }[]; related_workflow_posts: { post_id: number; slug: string }[] }> };
type Draft = { package: { document: { category: string; post: { slug: string } }; review: unknown }; validation: { mode: string; target_id: number | null } };
const initial = (category = "jobs", title = "") => JSON.stringify({ category, translations: { en: { title }, mr: { title: "" }, hi: { title: "" } }, evidence: [{ field: "title_en", quote: "", page: null }, { field: "title_mr", quote: "", page: null }, { field: "title_hi", quote: "", page: null }] }, null, 2);

export default function NotificationReviewPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useAuth();
  const router = useRouter();
  const isAdmin = user?.roles?.includes("admin") === true;
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmGeneration,setConfirmGeneration] = useState(false);
  const [editorial, setEditorial] = useState(() => initial());
  const [category, setCategory] = useState("jobs");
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
        if (!controller.signal.aborted) { setNotice(data); const first = data.possible_categories[0] || "jobs"; setCategory(first); setEditorial(initial(first, data.title)); }
      } catch { if (!controller.signal.aborted) setError("Unable to load notice."); }
    }
    void load();
    return () => controller.abort();
  }, [isAdmin, endpoint]);

  async function validate(ai = false) {
    setBusy(true); setError(""); setDraft(null);
    try {
      if (mode === "update" && (!Number.isSafeInteger(Number(target)) || Number(target) < 1)) throw new Error("Select a valid existing post ID.");
      const target_id = mode === "update" ? Number(target) : null;
      let payload;
      if (ai) {
        payload = { action: "ai", category, mode, target_id };
      } else {
        const input = JSON.parse(editorial);
        for (const [lang, label] of [["en", "English"], ["mr", "Marathi"], ["hi", "Hindi"]]) {
          if (typeof input?.translations?.[lang]?.title !== "string" || !input.translations[lang].title.trim()) throw new Error("Enter the " + label + " title before validation.");
        }
        payload = { editorial: { ...input, category }, mode, target_id };
      }
      const response = await adminFetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : Object.entries(data).map(([key, value]) => key + ": " + (typeof value === "string" ? value : JSON.stringify(value))).join("; "));
      setDraft(data as Draft);
    } catch (err) { setError(err instanceof Error ? err.message : "Validation failed."); }
    finally { setBusy(false); }
  }

  function download(reviewPackage = false) {
    if (!draft) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(reviewPackage ? draft.package : draft.package.document, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = draft.package.document.post.slug + (reviewPackage ? ".review.json" : ".json");
    anchor.click(); URL.revokeObjectURL(url);
  }

  if (loading) return <AdminLoadingSkeleton fullPage />;
  if (!isAdmin) return null;
  return <main className="admin-page"><div className="admin-shell">
    <header className="admin-topbar"><div><span className="admin-eyebrow">CONTENT AUTOMATION</span><h1>Review notification JSON</h1><p>{notice?.title}</p></div><Link className="admin-secondary-button management-back-button" href="/admin/notifications"><ArrowLeftIcon size={16}/><span className="management-back-full">Back to inbox</span><span className="management-back-short">Back</span></Link></header>
    {error && <div className="admin-error" role="alert">{error}</div>}
    {!notice && !error && <AdminLoadingSkeleton />}
    {notice && <section className="admin-post-panel" style={{ padding: "clamp(12px, 2vw, 24px)", display: "grid", gap: 16, minWidth: 0 }}>
      <p><a href={notice.source_url} target="_blank" rel="noopener noreferrer">Open original source</a> · Categories: {notice.possible_categories.join(", ")}</p>
      {notice.amendment_signals.length > 0 && <p>Possible amendment: {notice.amendment_signals.join(", ")}</p>}
      {notice.previous_title && <p>Previous notice title: {notice.previous_title}</p>}
      {Object.entries(notice.matching_suggestions).map(([category, match]) => <div key={category}><strong>{category} — possible matches (review required)</strong>{match.possible_update_targets.map(row => <p key={row.post_id}>Update candidate: #{row.post_id} · {row.slug}</p>)}{match.related_workflow_posts.map(row => <p key={row.post_id}>Related post: #{row.post_id} · {row.slug}</p>)}</div>)}
      <p>Supply verified editorial text and page references. Translation and factual accuracy require manual review. Validation does not save any post.</p>
      <details><summary>PDF evidence preview</summary>
        <p>{notice.pdf_error || (notice.pdf_checked_at ? "Last checked: " + new Date(notice.pdf_checked_at).toLocaleString() : "PDF has not been checked yet.")}</p>
        {notice.pdf_changed_at && <p>PDF amendment detected; review again.</p>}
        {notice.pdf_pages.length ? notice.pdf_pages.map(page => <div key={page.page}><strong>Page {page.page}</strong><pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxHeight: 240, overflow: "auto" }}>{page.text}</pre></div>) : <p>No extracted PDF text available. Open the original source.</p>}
        {notice.pdf_pages.length > 0 && <p>Preview limited to six pages and 4,000 characters per page.</p>}
      </details>
      <div className="admin-filters">
        <select aria-label="Category" value={category} disabled={busy} onChange={event => { const next = event.target.value; setCategory(next); setEditorial(initial(next, notice.title)); setDraft(null); setError(""); }} >{notice.possible_categories.map(value => <option key={value} value={value}>{value}</option>)}</select>
        <select aria-label="Import mode" disabled={busy} value={mode} onChange={event => { setMode(event.target.value); setDraft(null); }}><option value="create">New draft</option><option value="update">Existing post update</option></select>
        {mode === "update" && <input aria-label="Existing post ID" type="number" min={1} value={target} disabled={busy} onChange={event => { setTarget(event.target.value); setDraft(null); }} />}
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        <h2>AI-assisted generation</h2>
        <p>{!notice.ai_configured ? "AI is disabled or not configured. Manual JSON review is available." : notice.document_type !== "pdf" || !notice.pdf_pages.length || notice.pdf_error ? "A successfully extracted PDF is required." : "Generation uses the configured paid API. Review every fact before import."}</p>
        <div><button className="admin-secondary-button" type="button" disabled={busy || !notice.ai_configured || notice.document_type !== "pdf" || !notice.pdf_pages.length || !!notice.pdf_error} onClick={() => setConfirmGeneration(true)}>Generate AI JSON</button></div>
      </div>
      <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
      <h2>Manual JSON review</h2>
      <label htmlFor="notification-editorial">Editorial input JSON — complete all three titles and source quotes.</label>
      <textarea id="notification-editorial" rows={20} style={{ width: "100%", boxSizing: "border-box", fontFamily: "monospace", resize: "vertical", padding: 12 }} disabled={busy} value={editorial} onChange={event => { setEditorial(event.target.value); setDraft(null); }} />
      <button className="admin-secondary-button" type="button" disabled={busy} onClick={() => void validate()}>{busy ? "Processing..." : "Validate manual JSON"}</button>
      </div>
      {draft && <div><h2>Validated draft preview</h2><p>Schema and serializer checks passed. This is not factual verification or publication approval.</p>
        <textarea aria-label="Draft JSON preview" readOnly rows={16} style={{ width: "100%", boxSizing: "border-box", fontFamily: "monospace", resize: "vertical", padding: 12 }} value={JSON.stringify(draft.package.document, null, 2)} />
        <div className="admin-top-actions"><button type="button" className="admin-secondary-button" onClick={() => download()}>Download import JSON</button><button type="button" className="admin-secondary-button" onClick={() => download(true)}>Download review package</button>
        <ImportPostButton key={draft.package.document.post.slug + ":" + draft.validation.target_id} initialCategory={draft.package.document.category} singleCreate={draft.validation.mode === "create"} target={draft.validation.target_id === null ? undefined : { id: draft.validation.target_id, category: draft.package.document.category }} />
        </div><p>Download and select the JSON in the existing import dialog. Recheck the import preview before saving.</p>
      </div>}
    </section>}
  </div><ConfirmDialog open={confirmGeneration} title="Generate AI draft?" message="Generate one AI-assisted draft? This may incur API charges." confirmText="Generate" cancelText="Cancel" loading={busy} onCancel={()=>setConfirmGeneration(false)} onConfirm={()=>{setConfirmGeneration(false);void validate(true);}}/></main>;
}
