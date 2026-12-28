/* File Location: shivanyams/src/app/admin/tags/AdminTagsPage.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: a3865b24dcae82706936f874712c6b5d0e0f2fbb
 * Both repositories are read-only references.
 */
// Cleanup Status: Cleanup Pending

// Cleanup Information: Legacy admin CSS remains; identical counter now uses shared app-local AnimatedNumber. No rendered UI or CSS changes; runtime verification pending.

"use client";
import { ManagementSearch } from "@/components/admin/ManagementSearch";
import { ManagementPageSkeleton, ManagementBone } from "@/components/admin/ManagementPageSkeleton";
import { TAGS_PAGE_SIZE, TagsRowsSkeleton, TagsPaginationSkeleton } from "@/components/admin/TagsLoadingSkeleton";
import { RefreshGlyph } from "@/components/admin/RefreshGlyph";


import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatedNumber } from "../../../components/admin/AnimatedNumber";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, ConfirmDialog, Modal, Select, TagIcon } from "shivanya-ui";
import { API_URL } from "../../../components/portal/category/CategoryGrid";
import { adminFetch, formatCompactNumber, slugify } from "../admin-utils";
import "../../../styles/legacy/app/admin/admin.css";
import "../../../styles/legacy/app/admin/tags/tags.css";

type TagRow = { name: string; count: number };
type TagSort = "popular" | "least" | "az" | "za";


export default function AdminTagsPage({ staff = false }: { staff?: boolean }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const isAdmin = staff ? !!user : user?.roles?.includes("admin") === true;
  const endpoint = `${API_URL}/${staff ? "staff" : "admin"}/tags/`;
  const [readOnly, setReadOnly] = useState(staff);
  const [tags, setTags] = useState<TagRow[]>([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<TagSort>("popular");
  const [loadingTags, setLoadingTags] = useState(true);
  const [error, setError] = useState("");
  const [busyTag, setBusyTag] = useState<string | null>(null);
  const [editingTag, setEditingTag] = useState<TagRow | null>(null);
  const [editName, setEditName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasLoadedTags, setHasLoadedTags] = useState(false);
  const pageSize = TAGS_PAGE_SIZE;

  const loadTagsData = useCallback(async () => {
    try {
      const response = await adminFetch(endpoint, { cache: "no-store" });
      const payload = await response.json().catch(() => []);
      if (!response.ok) throw new Error(payload.detail || `Unable to load tags (${response.status}).`);
      setTags(Array.isArray(payload) ? payload : (Array.isArray(payload.tags) ? payload.tags : []));
      setReadOnly(staff && payload.read_only !== false);
      setHasLoadedTags(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load tags.");
    } finally {
      setLoadingTags(false);
    }
  }, [endpoint, staff]);

  useEffect(() => {
    if (!loading && !isAdmin) router.replace("/");
  }, [loading, isAdmin, router]);

  const loadTags = async () => {
    setLoadingTags(true);
    setError("");
    await loadTagsData();
  };

  const [previousLoad, setPreviousLoad] = useState(() => [isAdmin] as const);
  if (previousLoad[0] !== isAdmin) {
    setPreviousLoad([isAdmin]);
    if (isAdmin) {
      setLoadingTags(true);
      setHasLoadedTags(false);
      setError("");
    }
  }
  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    queueMicrotask(() => {
      if (active) void loadTagsData();
    });
    return () => { active = false; };
  }, [isAdmin, loadTagsData]);

  const filteredTags = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const rows = tags.filter((tag) => !query || tag.name.toLocaleLowerCase().includes(query));
    return [...rows].sort((a, b) => {
      if (sort === "least") return a.count - b.count || a.name.localeCompare(b.name);
      if (sort === "az") return a.name.localeCompare(b.name);
      if (sort === "za") return b.name.localeCompare(a.name);
      return b.count - a.count || a.name.localeCompare(b.name);
    });
  }, [tags, search, sort]);

  const pageCount = Math.max(1, Math.ceil(filteredTags.length / pageSize));

  const visibleTags = filteredTags.slice((page - 1) * pageSize, page * pageSize);
  const firstTag = filteredTags.length ? (page - 1) * pageSize + 1 : 0;
  const lastTag = Math.min(page * pageSize, filteredTags.length);

  const [previousSearchSort, setPreviousSearchSort] = useState(() => [search, sort] as const);
  if (previousSearchSort[0] !== search || previousSearchSort[1] !== sort) {
    setPreviousSearchSort([search, sort]);
    setPage(1);
  }

  if (page > pageCount) {
    setPage(pageCount);
  }

  function openEdit(tag: TagRow) {
    setEditingTag(tag);
    setEditName(tag.name);
    setError("");
  }

  async function renameTag() {
    if (!editingTag) return;
    const nextName = editName.trim();
    if (!nextName) {
      setError("Please enter a tag name.");
      return;
    }
    if (nextName.length > 100) {
      setError("Tag names must be 100 characters or fewer.");
      return;
    }
    if (nextName === editingTag.name) {
      setEditingTag(null);
      return;
    }

    setBusyTag(editingTag.name);
    setError("");
    try {
      const response = await adminFetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ old_name: editingTag.name, new_name: nextName }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || payload.new_name || `Rename failed (${response.status}).`);
      if (Array.isArray(payload.tags)) setTags(payload.tags);
      setEditingTag(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to rename tag.");
    } finally {
      setBusyTag(null);
    }
  }

  async function deleteTag() {
    if (!deleteTarget) return;
    const name = deleteTarget;
    setBusyTag(name);
    setError("");
    try {
      const response = await adminFetch(endpoint, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || `Delete failed (${response.status}).`);
      if (Array.isArray(payload.tags)) setTags(payload.tags);
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete tag.");
    } finally {
      setBusyTag(null);
    }
  }

  if (loading) return <ManagementPageSkeleton kind="tags" staff={staff}/>;
  if (!isAdmin) return null;

  return (
    <main className="admin-page admin-tags-page">
      <div className="admin-shell">
        <header className="admin-topbar management-compact-header">
          <div>
            <span className="admin-eyebrow">SHIVANYAMS CONTENT MANAGEMENT</span>
            <h1>Manage Tags</h1>
            <p>Rename or delete tags used across jobs, schemes, articles and other content.</p>
          </div>
          <div className="admin-top-actions admin-tags-header-actions">
            <Link href={staff ? "/staff" : "/admin"} aria-label="Go back" title="Go back" className="admin-secondary-button management-back-button management-icon-back"><ArrowLeftIcon size={16} /><span className="management-back-full">{staff ? "Manage Site" : "Back to dashboard"}</span><span className="management-back-short">Back</span></Link>
          </div>
        </header>

        <section className="admin-post-panel admin-tags-panel" aria-busy={loadingTags}>
          <div className="admin-panel-heading admin-tags-panel-heading">
            <div className="admin-tags-heading-copy">
              <h2><TagIcon size={18} /> All tags</h2>
              <p>{staff ? "Changes apply only to permitted published posts." : "Changes apply to every post using the tag."}</p>
            </div>
            <div className="admin-tags-total" aria-label={loadingTags && !hasLoadedTags ? "Loading total tags" : `${tags.length} total tags`}>
              <strong>{loadingTags && !hasLoadedTags ? <ManagementBone width="5ch" height="18px"/> : <AnimatedNumber value={tags.length} fromCurrent/>}</strong>
              <span className="admin-tags-label-desktop">Total tags</span><span className="admin-tags-label-mobile">Total</span>
            </div>
            <button type="button" aria-label="Refresh tags" title="Refresh tags" className="admin-secondary-button admin-tags-refresh" onClick={() => void loadTags()} disabled={loadingTags} aria-busy={loadingTags}>
              <RefreshGlyph size={16} spinning={loadingTags}/>
            </button>
          </div>

          <div className="admin-filters admin-tags-filters">
            <ManagementSearch
              type="search"
              value={search}
              onValueChange={value=> setSearch(value)}
              placeholder="Search tags..."
              aria-label="Search tags"
            />
            <Select
              size="sm"
              fullWidth
              value={sort}
              onChange={(event) => setSort(event.target.value as TagSort)}
              aria-label="Sort tags"
              options={[
                { value: "popular", label: "Most used" },
                { value: "least", label: "Least used" },
                { value: "az", label: "Name: A to Z" },
                { value: "za", label: "Name: Z to A" },
              ]}
            />
          </div>

          {error && !editingTag && deleteTarget === null ? <div className="admin-error" role="alert">{error}</div> : null}

          {loadingTags && !hasLoadedTags ? (
            <TagsRowsSkeleton readOnly={readOnly}/>
          ) : visibleTags.length ? (
            <div className="admin-table-wrap admin-tags-table-wrap">
              <table className="admin-post-table admin-tags-table">
                <thead>
                  <tr>
                    <th scope="col">Tag</th>
                    <th scope="col">Posts</th>
                    {!readOnly && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {visibleTags.map((tag) => {
                    const slug = slugify(tag.name);
                    return (
                      <tr key={tag.name}>
                        <td>
                          <Link href={`/tags/${slug}`} target="_blank" className="admin-tag-name">{tag.name}</Link>
                        </td>
                        <td>{formatCompactNumber(tag.count)}</td>
                        {!readOnly && <td>
                          <div className="admin-tag-actions">
                            <button type="button" disabled={busyTag !== null} onClick={() => openEdit(tag)}>Edit</button>
                            <button type="button" className="danger" disabled={busyTag !== null} onClick={() => setDeleteTarget(tag.name)}>Delete</button>
                          </div>
                        </td>}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-empty">{search.trim() ? "No tags match your search." : "No tags are available yet."}</div>
          )}

          {loadingTags && !hasLoadedTags ? <TagsPaginationSkeleton/> : filteredTags.length > 0 ? (
            <div className="admin-table-footer">
              <span>Showing {firstTag}–{lastTag} of {formatCompactNumber(filteredTags.length)} tags</span>
              <div className="admin-pagination">
                <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
                <span>Page {page} of {pageCount}</span>
                <button type="button" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next</button>
              </div>
            </div>
          ) : null}
        </section>
      </div>
      <footer className="admin-footer">SHIVANYAMS · Content Administration</footer>

      <Modal
        open={editingTag !== null}
        title="Edit tag"
        size="sm"
        onClose={() => {
          if (busyTag === null) setEditingTag(null);
        }}
        closeOnOverlayClick={busyTag === null}
        closeOnEscape={busyTag === null}
        footer={
          <div className="admin-tags-modal-actions">
            <button type="button" className="admin-secondary-button" disabled={busyTag !== null} onClick={() => setEditingTag(null)}>Cancel</button>
            <button type="button" className="admin-primary-button" disabled={busyTag !== null || !editName.trim() || editName.trim() === editingTag?.name} onClick={() => void renameTag()}>
              {busyTag !== null ? "Saving..." : "Save changes"}
            </button>
          </div>
        }
      >
        <div className="admin-tags-edit-field">
          {error ? <div className="admin-error" role="alert">{error}</div> : null}
          <label htmlFor="admin-edit-tag-name">Tag name</label>
          <input
            id="admin-edit-tag-name"
            autoFocus
            maxLength={100}
            value={editName}
            onChange={(event) => setEditName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void renameTag();
            }}
            placeholder="Enter tag name"
          />
          <small>{staff ? "Changing this name updates permitted published posts only." : "Changing this name updates the tag on all posts that use it."}</small>
        </div>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete tag?"
        message={
          <div>
            {deleteTarget ? `Delete “${deleteTarget}” from ${staff ? "permitted published posts" : "every post that uses it"}? This action cannot be undone.` : ""}
            {error ? <p className="admin-tags-dialog-error" role="alert">{error}</p> : null}
          </div>
        }
        confirmText="Delete tag"
        cancelText="Cancel"
        variant="danger"
        loading={deleteTarget !== null && busyTag === deleteTarget}
        closeOnOverlayClick={busyTag === null}
        closeOnEscape={busyTag === null}
        onCancel={() => {
          if (busyTag === null) setDeleteTarget(null);
        }}
        onConfirm={() => void deleteTag()}
      />
    </main>
  );
}
