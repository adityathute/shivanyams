/* File Location: shivanyams/src/app/admin/edit-post/[kind]/[slug]/page.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 312c7c24b5ab1211f534ce9c2f871004d0441398
 * Both repositories are read-only references.
 */
// Cleanup Status: Clean
// Cleanup Info: Route authorization and editor parameter forwarding retained; shared category-aware editor skeleton during authentication.

// UI Components: 2 JSX components (PostEditor and PostEditorSkeleton, app-local)
// SDK UI Components used: 0 direct
// Custom UI Components: 2 (PostEditor and PostEditorSkeleton references)
// CSS Selectors: 0 in this file
// Cleanup: Existing editor reuse and route authorization retained; no duplicate editor UI.

"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import PostEditor, { PostEditorSkeleton } from "../../../../../components/admin/PostEditor";

export default function EditPostPage() {
  const router = useRouter();
  const params = useParams<{ kind: string; slug: string }>();
  const { user, loading } = useAuth();
  const isAdmin = user?.roles?.includes("admin") === true;

  useEffect(() => {
    if (!loading && !isAdmin) router.replace("/");
  }, [loading, isAdmin, router]);

  if (loading) return <PostEditorSkeleton isTools={params.kind === "tools"} />;
  if (!isAdmin) return null;
  return <PostEditor initialKind={params.kind} editSlug={params.slug} />;
}
