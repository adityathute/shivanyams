/* File Location: shivanyams/src/app/admin/add-post/page.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 312c7c24b5ab1211f534ce9c2f871004d0441398
 * Both repositories are read-only references.
 */
// Cleanup Status: Clean
// Cleanup Info: Admin guard and route rendering reviewed; no safe simplification needed.

// UI Components: 1 JSX component (PostEditor, app-local)
// SDK UI Components used: 0 direct
// Custom UI Components: 1 (PostEditor reference)
// CSS Selectors: 0 in this file
// Cleanup: Admin guard and route rendering retained; SDK UI inventory checked, no route-level control UI to replace.

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import dynamic from "next/dynamic";
import { PostEditorSkeleton } from "../../../components/admin/PostEditorSkeleton";

// Keep the heavy editor out of the initial authorization/loading shell.
const PostEditor = dynamic(() => import("../../../components/admin/PostEditor"), {
  loading: () => <PostEditorSkeleton creating />,
});

export default function AddPostPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const isAdmin = user?.roles?.includes("admin") === true;

  useEffect(() => {
    if (!loading && !isAdmin) router.replace("/");
  }, [loading, isAdmin, router]);

  if (loading) return <PostEditorSkeleton creating />;
  if (!isAdmin) return <main className="post-editor-page"><div className="post-editor-shell"><header className="post-editor-header"><div><h1>Add New Post</h1><p role="status">Returning to website…</p></div></header></div></main>;
  return <PostEditor />;
}
