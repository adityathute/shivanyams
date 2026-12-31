/* File Location: shivanyams/src/app/admin/preview/[kind]/[slug]/page.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 312c7c24b5ab1211f534ce9c2f871004d0441398
 * Both repositories are read-only references.
 */
// Cleanup Status: Cleanup Pending
// Cleanup Info: Route and abort handling reviewed; API payload casts and preview category mapping need a wider type-contract review.

// UI Components: 1 shared component (PortalPostDetail) plus native main/div/button/span elements
// SDK UI Components available for review: Button
// SDK UI Components currently used: 0 direct; preview banner uses native button
// Custom UI Components: 1 shared app component reference (PortalPostDetail)
// CSS Selectors: 0 defined; 3 existing class hooks referenced (portal-post-detail, portal-post-loading, admin-version-preview-banner)
// Cleanup: API payload casts and category mapping pending type-contract review; SDK button reuse can be assessed during UI refactor.

"use client";

import { useEffect, useState } from "react";
import { subscribePortalDataChanges } from "../../../../../lib/authenticated-fetch";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, ConfirmDialog } from "shivanya-ui";
import { API_URL } from "../../../../../components/portal/category/CategoryGrid";
import {
  mapPost,
  type ApiPost,
  type Item,
  type ItemType,
} from "../../../../../components/portal/data/portal-data";
import {
  PortalPostDetail,
  type CategorySlug,
} from "../../../../../components/portal/post/PortalPostDetail";
import { adminFetch } from "../../../admin-utils";
import { PreviewAuditActions, PreviewActionIcon } from "../../../../../components/admin/PreviewAuditActions";
import { PreviewStatusBadges } from "../../../../../components/admin/PreviewStatusBadges";
import { RevisionHistory } from "../../../../../components/admin/RevisionHistory";
import { PreviewOwnPosts } from "../../../../../components/admin/PreviewOwnPosts";
import { PreviewLoadingSkeleton } from "../../../../../components/admin/PreviewLoadingSkeleton";
import { safeDashboardReturn, previewHref } from "../../../../../lib/preview-navigation";
import { latestPendingPreviewVersion, type PreviewVersion } from "../../../../../lib/preview-status";

const PREVIEW_CATEGORIES: Record<CategorySlug, ItemType> = {
  jobs: "job",
  schemes: "scheme",
  exams: "examination",
  "admit-cards": "admit",
  results: "result",
  guides: "guide",
  videos: "video",
  tools: "tool",
};

const LEGACY_CATEGORIES: Readonly<Record<string, CategorySlug>> = {
  examination: "exams",
  "admit-card": "admit-cards",
  articles: "guides",
  "articles-guides": "guides",
};

function resolvePreviewCategory(kind: string): CategorySlug | null {
  if (Object.hasOwn(PREVIEW_CATEGORIES, kind)) return kind as CategorySlug;
  return Object.hasOwn(LEGACY_CATEGORIES, kind) ? LEGACY_CATEGORIES[kind] : null;
}

type VersionPreview = PreviewVersion & {
  payload?: Partial<ApiPost>;
};

export default function AdminPostPreviewPage() {
  const params = useParams<{ kind: string; slug: string }>();
  const category = resolvePreviewCategory(params.kind);
  const searchParams = useSearchParams();
  const versionId = searchParams.get("version");
  const liveOnly = searchParams.get("live") === "1";
  const back = safeDashboardReturn(searchParams.get("back"),false,"/admin/posts");
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const isAdmin = user?.roles?.includes("admin") === true;
  const [previewItem, setPreviewItem] = useState<Item | null>(null);
  const [auditDocument,setAuditDocument]=useState<ApiPost|null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [postInfo,setPostInfo] = useState<{id:number|string;status:string;pendingId?:number;unpublished:boolean;historical:boolean;version?:string;workingVersion?:string;liveVersion?:string}|null>(null);
  const [refresh,setRefresh] = useState(0);
  const [publishing,setPublishing] = useState(false);
  const [confirmPublish,setConfirmPublish] = useState(false);
  const [publishError,setPublishError] = useState("");
  useEffect(()=>{if(!isAdmin)return;return subscribePortalDataChanges(()=>setRefresh(value=>value+1));},[isAdmin]);

  useEffect(() => {
    if (authLoading) return;
    if (!isAdmin) {
      router.replace("/");
      return;
    }

    if (!category || !params.slug) {
      let active = true;
      queueMicrotask(() => {
        if (!active) return;
        setError("This preview link is not valid.");
        setLoading(false);
      });
      return () => { active = false; };
    }

    const apiKind = category;
    const itemType = PREVIEW_CATEGORIES[category];
    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      setLoading(true);
      setError("");
      setPreviewItem(null);
      setAuditDocument(null);
      setPostInfo(null);
    });

    async function loadPreview() {
      try {
        const response = await adminFetch(
          `${API_URL}/admin/content/${apiKind}/${encodeURIComponent(params.slug)}/`,
          { cache: "no-store", signal: controller.signal },
        );
        const basePost = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(basePost.detail || "Unable to load this post preview.");
        }

        let post = basePost as ApiPost;
        let previewState = String(basePost.status ?? "");
        let version: string | undefined = basePost.content_version;
        let workingVersion: string | undefined = basePost.working_version;
        const liveVersion: string | undefined = basePost.status === "published" ? basePost.content_version : undefined;
        let pendingId: number | undefined;
        let unpublished = false;
        if (versionId || (!liveOnly && basePost.has_unpublished_changes === true)) {
          const postId = (basePost as { id?: number }).id;
          if (!postId) throw new Error("Unable to identify this post's version history.");
          const versionsResponse = await adminFetch(
            `${API_URL}/admin/content/${postId}/versions/${versionId ? "" : "?compact=1"}`,
            { cache: "no-store", signal: controller.signal },
          );
          const versions = await versionsResponse.json().catch(() => []);
          if (!versionsResponse.ok || !Array.isArray(versions)) throw new Error("Unable to load version history.");
          const pending = latestPendingPreviewVersion(versions as VersionPreview[]);
          const selected = versionId ? (versions as VersionPreview[]).find(version => String(version.id) === versionId) : pending;
          if (!selected?.payload) throw new Error("The selected saved version is unavailable.");
          post = {...post, ...selected.payload, id:post.id, category:post.category, slug:selected.payload.slug??post.slug} as ApiPost;
          // Preserve the saved document for audit; sanitize only the public renderer copy.
          if (versionId) {
            previewState = selected.is_published || selected.published_at ? "published" : "draft";
            version = selected.content_version;
            workingVersion = selected.content_version;
            unpublished = pending?.id === selected.id;
          } else {
            pendingId = selected.id;
            workingVersion = selected.content_version;
            if (previewState !== "published") version = selected.content_version;
            unpublished = previewState === "published";
          }
        }
        if (!controller.signal.aborted) {
          setPostInfo({id:post.id,status:previewState,pendingId,unpublished,historical:Boolean(versionId),version,workingVersion,liveVersion});
          setAuditDocument(post);
          const displayPost = Array.isArray(post.related_posts)?{...post,related_posts:post.related_posts.filter(relation=>Boolean(relation.post?.id))}:post;
          setPreviewItem(mapPost(displayPost, itemType));
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : "Unable to load this post preview.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadPreview();
    return () => controller.abort();
  }, [authLoading, isAdmin, category, params.slug, router, versionId, liveOnly, refresh]);

  if (authLoading) return <PreviewLoadingSkeleton/>;
  if (!isAdmin) return null;

  if (loading) {
    return <PreviewLoadingSkeleton/>;
  }

  if (error || !previewItem || !category) {
    return (
      <main className="portal-post-detail">
        <div className="portal-post-detail-inner">
          <div className="portal-post-loading">{error || "This post preview is unavailable."}<Link className="portal-preview-button portal-preview-back" href={back} aria-label="Back to Posts"><ArrowLeftIcon size={16} decorative/><span className="portal-preview-back-desktop">Back to Posts</span><span className="portal-preview-back-mobile">Back</span></Link></div>
        </div>
      </main>
    );
  }

  async function publish() {
    if (!postInfo || versionId || liveOnly || publishing) return;
    setConfirmPublish(false);setPublishing(true);setPublishError("");
    try {
      const endpoint = postInfo.pendingId ? `${API_URL}/admin/content/${postInfo.id}/versions/${postInfo.pendingId}/publish/?compact=1` : `${API_URL}/admin/content/${postInfo.id}/review/`;
      const response = await adminFetch(endpoint, {
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(postInfo.pendingId ? {} : {status:"published"}),
      });
      if (!response.ok) throw new Error("Unable to publish this post. Check the current status in the editor.");
      setPostInfo({...postInfo,status:"published",pendingId:undefined,unpublished:false});
      setRefresh(value=>value+1);
    } catch(error) {setPublishError(error instanceof Error ? error.message : "Publication failed.");}
    finally {setPublishing(false);}
  }
  const editKind = category === "exams" ? "exams" : category;
  return <><PortalPostDetail category={category} previewItem={previewItem} previewSidebar={<PreviewOwnPosts admin currentKey={"post:"+postInfo?.id} back={back} initialStatus={searchParams.get("sidebar_status")} revision={refresh}/>} previewStatus={<PreviewStatusBadges status={postInfo?.unpublished?"edited":postInfo?.status} historical={postInfo?.historical} version={postInfo?.unpublished?postInfo?.workingVersion:postInfo?.version} liveVersion={postInfo?.liveVersion}/>} previewToolbar={
    <div className="portal-preview-actions">
      <Link className="portal-preview-button portal-preview-back" href={back} aria-label="Back to Posts"><ArrowLeftIcon size={16} decorative/><span className="portal-preview-back-desktop">Back to Posts</span><span className="portal-preview-back-mobile">Back</span></Link>
      {auditDocument&&postInfo&&<PreviewAuditActions key={String(postInfo.id)+":"+String(versionId??postInfo.pendingId??"live")+":"+refresh} target={{kind:"post",id:Number(postInfo.id),title:String(auditDocument.title_en??""),documentScope:liveOnly?"published":"latest",editHref:previewHref("/admin/edit-post/"+editKind+"/"+encodeURIComponent(params.slug),back,searchParams.get("sidebar_status")??undefined,Number(searchParams.get("sidebar_page")||1)),...((versionId||postInfo.pendingId||postInfo.status!=="published")?{preview:{category,document:auditDocument,version:postInfo.workingVersion??postInfo.version??"",status:postInfo.unpublished?"edited":postInfo.status}}:{})}}/>}
      <Link className="portal-preview-button" href={previewHref("/admin/edit-post/" + editKind + "/" + encodeURIComponent(params.slug),back,searchParams.get("sidebar_status")??undefined,Number(searchParams.get("sidebar_page")||1))}><PreviewActionIcon name="edit"/>{versionId ? "Back to Editor" : "Edit Post"}</Link>
      {postInfo && <RevisionHistory endpoint={"/admin/content/"+postInfo.id+"/versions/"} adminPost previewHref={id=>"?"+new URLSearchParams({version:String(id),back})} onRestore={()=>{router.replace("/admin/preview/"+category+"/"+encodeURIComponent(params.slug)+"?"+new URLSearchParams({back}));setRefresh(value=>value+1);}}/>}
      {!versionId && !liveOnly && postInfo && (postInfo.pendingId || postInfo.status !== "published") && <button className="portal-preview-button primary" disabled={publishing} type="button" onClick={()=>setConfirmPublish(true)}><PreviewActionIcon name="publish"/>{postInfo.unpublished ? "Publish Changes" : "Publish"}</button>}
      {publishError && <span className="portal-preview-error" role="alert">{publishError}</span>}
    </div>
  }/><ConfirmDialog open={confirmPublish} title="Publish post?" message="Publish this saved post to the public website?" confirmText="Publish" cancelText="Cancel" loading={publishing} onCancel={()=>setConfirmPublish(false)} onConfirm={()=>void publish()}/></>;
}
