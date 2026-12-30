/* File Location: shivanyams/src/lib/admin-post-derivations.ts
 * Reference Repositories: shivanya-sdk and shivanya-auth (read-only).
 * Repository Commit: 054ca371592eea5f50bc9ba5966e5c480a543db9
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Prepare admin filter inputs and count post statuses in one pass. UI/SDK/CSS: 0. Local verification pending.
 */
type AdminFilterRow = {
  id?: number;
  category: { slug: string };
  status: string;
  has_unpublished_changes?: boolean;
  is_active?: boolean;
  title_en?: string;
  title_mr?: string;
  slug: string;
};

export function createAdminPostFilter<T extends AdminFilterRow>(
  filters: { category: string; status: string; active: string; updatedWithin: string; search: string; now: number },
  getUpdatedTimestamp: (post: T) => number,
): (post: T) => boolean {
  const query = filters.search.trim().toLowerCase();
  const maxAge = Number(filters.updatedWithin) * 24 * 60 * 60 * 1000;
  return (post) => {
    if (filters.category !== "all" && post.category.slug !== filters.category) return false;
    if (filters.status === "edited" ? !(post.status === "published" && post.has_unpublished_changes) : filters.status !== "all" && post.status !== filters.status) return false;
    if (filters.active !== "all" && (filters.active === "active" ? post.is_active === false : post.is_active !== false)) return false;
    if (filters.updatedWithin !== "all") {
      const updatedAt = getUpdatedTimestamp(post);
      if (!(updatedAt > 0 && filters.now - updatedAt <= maxAge)) return false;
    }
    if (/^#\d+$/.test(query)) return String(post.id) === query.slice(1).replace(/^0+(?=\d)/, "");
    const numericId = /^\d+$/.test(query) ? query.replace(/^0+(?=\d)/, "") : "";
    return !query || (numericId !== "" && String(post.id) === numericId) || [post.title_en, post.title_mr, post.slug].some(value => value?.toLowerCase().includes(query));
  };
}

export function summarizeAdminPosts(posts: readonly { status: string; views_count?: number }[]) {
  let published = 0, drafts = 0, review = 0, views = 0;
  for (const post of posts) {
    if (post.status === "published") published++;
    else if (post.status === "draft") drafts++;
    else if (post.status === "pending_review") review++;
    views += post.views_count || 0;
  }
  return { published, drafts, review, views };
}
