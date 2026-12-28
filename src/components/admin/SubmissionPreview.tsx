"use client";

import { postExportFilename } from "../../lib/post-export-filename";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, ConfirmDialog } from "shivanya-ui";
import { API_URL } from "../portal/category/CategoryGrid";
import { mapPost, type ApiPost, type Item, type ItemType } from "../portal/data/portal-data";
import { PortalPostDetail, type CategorySlug } from "../portal/post/PortalPostDetail";
import { adminFetch } from "../../app/admin/admin-utils";
import { PreviewAuditActions, PreviewActionIcon } from "./PreviewAuditActions";
import { PreviewStatusBadges } from "./PreviewStatusBadges";
import { RevisionHistory } from "./RevisionHistory";
import { PreviewOwnPosts } from "./PreviewOwnPosts";
import { PreviewLoadingSkeleton } from "./PreviewLoadingSkeleton";
import { RevisionConflict, type Conflict } from "./RevisionConflict";
import { safeDashboardReturn, previewHref } from "../../lib/preview-navigation";

const types: Record<CategorySlug, ItemType> = { jobs:"job",schemes:"scheme",exams:"examination","admit-cards":"admit",results:"result",guides:"guide",videos:"video",tools:"tool" };
type PreviewActions = {can_export?: boolean; can_edit?: boolean; can_submit?: boolean; can_approve?: boolean; can_approve_publish?: boolean; can_publish?: boolean; can_rebase?: boolean; revision?: number};
type PreviewResult = {key:string;auditDocument?:ApiPost;category?:CategorySlug;item?:Item;status?:string;actions?:PreviewActions;error?:string;version?:string;liveVersion?:string|null;historical?:boolean;conflict?:Conflict|null;adminPending?:boolean;pendingAdminId?:number|null};

export function SubmissionPreview({kind,id,admin=false}:{kind:string;id:string;admin?:boolean}) {
  const {user,loading,isAuthenticated} = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isAdmin = user?.roles?.includes("admin") === true;
  const userId = String(user?.id ?? "");
  const permitted = isAuthenticated && !!userId && (admin ? isAdmin : !isAdmin);
  const [result,setResult] = useState<PreviewResult|null>(null);
  const [refresh,setRefresh] = useState(0);
  const [busy,setBusy] = useState(false);
  const [confirmation,setConfirmation] = useState<"submit"|"approve"|"publish"|"approve_publish"|null>(null);
  const [actionError,setActionError] = useState("");
  const eventId=searchParams.get("event");
  const key = kind + ":" + id + ":" + userId + ":" + refresh + ":" + (eventId||"");
  const endpoint = admin ? "/admin/staff-submissions/" + id : "/staff/" + (kind === "post" ? "posts/" : "submissions/") + id;
  const dashboard = admin ? "/admin/staff/review" : "/staff";
  const back = safeDashboardReturn(searchParams.get("back"),!admin,dashboard);
  useEffect(() => {
    if (loading) return;
    if (!permitted) {router.replace("/");return;}
    if (![ "post","submission" ].includes(kind) || !/^\d+$/.test(id) || (admin && kind !== "submission")) {router.replace(dashboard);return;}
    const controller = new AbortController();
    async function load() {
      try {
        const response = await adminFetch(API_URL + endpoint + "/preview/" + (eventId?"?"+new URLSearchParams({event:eventId}):""),{signal:controller.signal,cache:"no-store"});
        if (!response.ok) throw new Error("Preview is unavailable.");
        const post:ApiPost & {status?:string;preview_actions?:PreviewActions;content_version?:string;live_version?:string|null;historical?:boolean;revision_conflict?:Conflict|null;admin_revision_pending?:boolean;pending_admin_version_id?:number|null} = await response.json();
        const category = post.category?.slug as CategorySlug;
        if (!Object.hasOwn(types,category)) throw new Error("Invalid preview category.");
        if (!controller.signal.aborted) setResult({key,category,auditDocument:post,item:mapPost(post,types[category]),status:post.status,actions:post.preview_actions,version:post.content_version,liveVersion:post.live_version,historical:post.historical,conflict:post.revision_conflict,adminPending:post.admin_revision_pending,pendingAdminId:post.pending_admin_version_id});
      } catch(error) { if (!controller.signal.aborted) setResult({key,error:error instanceof Error ? error.message : "Preview failed."}); }
    }
    void load(); return () => controller.abort();
  },[loading,permitted,kind,id,key,router,admin,dashboard,endpoint,eventId]);
  const current = result?.key === key ? result : null;
  async function downloadPost() {
    if(admin||kind!=="post"||busy||!current?.actions?.can_export)return;
    setBusy(true);setActionError("");
    try{
      const response=await adminFetch(API_URL+"/staff/posts/export/",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ids:[Number(id)]}),cache:"no-store"});
      if(!response.ok)throw new Error("Unable to export post ("+response.status+").");
      const result=await response.json();
      if(!Array.isArray(result.documents)||result.documents.length!==1)throw new Error("Invalid export response.");
      const url=URL.createObjectURL(new Blob([JSON.stringify(result.documents[0],null,2)],{type:"application/json"}));
      const anchor=document.createElement("a");anchor.href=url;anchor.download=postExportFilename({categories:[current.category || ""],count:1,slug:String(result.documents[0]?.post?.slug||"post-"+id),scope:"staff",extension:"json"});anchor.click();
      window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch(error){setActionError(error instanceof Error?error.message:"Export failed.");}
    finally{setBusy(false);}
  }
  async function act(action:"submit"|"approve"|"publish"|"approve_publish") {
    if (busy || current?.actions?.revision === undefined) return;
    setConfirmation(null);
    setBusy(true);setActionError("");
    try {
      const response = await adminFetch(API_URL + endpoint + "/",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,revision:current.actions.revision,...(["publish","approve_publish"].includes(action) && current.pendingAdminId ? {preserve_admin_draft:current.pendingAdminId}: {})})});
      if (!response.ok) {const data=await response.json().catch(()=>({}));throw new Error(typeof data.detail==="string"?data.detail:"Action unavailable. Refresh the preview and check the current status.");}
      setRefresh(value=>value+1);
    } catch(error) {setActionError(error instanceof Error ? error.message : "Action failed.");}
    finally {setBusy(false);}
  }
  async function rebase(choices:Record<string,"live"|"draft">) {
    if (busy || current?.actions?.revision === undefined || !current.conflict?.token) return false;
    setBusy(true);setActionError("");
    try {
      const response=await adminFetch(API_URL+endpoint+"/",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"rebase",revision:current.actions.revision,base_token:current.conflict.token,choices})});
      if (!response.ok) {
        const error=await response.json().catch(()=>({}));
        throw new Error(typeof error.detail==="string"?error.detail:"Unable to update revision. Check the choices and reload if the original changed.");
      }
      setRefresh(value=>value+1);
      return true;
    } catch(error) {setActionError(error instanceof Error?error.message:"Revision update failed.");return false;}
    finally {setBusy(false);}
  }
  if (loading) return <PreviewLoadingSkeleton/>;
  if (!permitted) return null;
  if (current?.error) return <main className="portal-post-detail"><div className="portal-post-loading" role="alert">{current.error}<Link className="portal-preview-button portal-preview-back" href={back} aria-label={admin?"Back to Submissions":"Back to Posts"}><ArrowLeftIcon size={16} decorative/><span className="portal-preview-back-desktop">{admin?"Back to Submissions":"Back to Posts"}</span><span className="portal-preview-back-mobile">Back</span></Link></div></main>;
  if (!current || !current.category || !current.item) return <PreviewLoadingSkeleton/>;
  const actions = current.actions ?? {};
  // Editable drafts open the shared editor directly; pending review must first be withdrawn.
  const editHref = kind === "submission"
    ? current.status === "pending_review" ? "/staff/submissions?submission=" + id + "&edit=1" : "/staff/editor?submission=" + id
    : "/staff/editor?target=" + id;
  return <><PortalPostDetail category={current.category} previewItem={current.item} previewSidebar={<PreviewOwnPosts admin={admin} currentKey={kind+":"+id} back={back} initialStatus={searchParams.get("sidebar_status")} revision={refresh}/>} previewStatus={<PreviewStatusBadges status={current.status} version={current.version} liveVersion={current.liveVersion} historical={current.historical}/>} previewNotice={current.conflict ? <RevisionConflict key={key} conflict={current.conflict} canUpdate={!!actions.can_rebase} busy={busy} onUpdate={rebase}/> : !current.historical && current.status==="approved" ? <p className="staff-version-status-note">{current.adminPending ? "Approved. Publishing will preserve the competing administrator draft in version history; it must be restored and compared before reuse." : "Approved by administrator. Awaiting publication."}</p> : undefined} previewToolbar={
    <div className="portal-preview-actions">
      <Link className="portal-preview-button portal-preview-back" href={back} aria-label={admin?"Back to Submissions":"Back to Posts"}><ArrowLeftIcon size={16} decorative/><span className="portal-preview-back-desktop">{admin?"Back to Submissions":"Back to Posts"}</span><span className="portal-preview-back-mobile">Back</span></Link>
      {current.auditDocument&&<PreviewAuditActions key={key} target={{kind:kind==="post"?"post":"submission",id:Number(id),title:String(current.auditDocument.title_en??""),editHref:actions.can_edit?previewHref(editHref,back,searchParams.get("sidebar_status")??undefined,Number(searchParams.get("sidebar_page")||1)):undefined,...((kind==="submission"||current.historical||current.status!=="published")?{preview:{category:current.category,document:current.auditDocument,version:current.version??"",status:current.status??"draft"}}:{})}}/>}
      {kind==="submission" && <RevisionHistory endpoint={endpoint+"/"} previewHref={event=>"?"+new URLSearchParams({event:String(event),back})}/>}
      {admin ? <>
        {!current.historical && ["pending_review","approved"].includes(current.status ?? "") && <Link className="portal-preview-button" href={dashboard + "?submission=" + id}><PreviewActionIcon name="review"/>Review Submission</Link>}
        {actions.can_approve && <button className="portal-preview-button primary" type="button" disabled={busy} onClick={()=>setConfirmation("approve")}><PreviewActionIcon name="approve"/>Approve</button>}
        {actions.can_approve_publish && <button className="portal-preview-button primary" type="button" disabled={busy} onClick={()=>setConfirmation("approve_publish")}><PreviewActionIcon name="approve"/>Approve &amp; Publish</button>}
        {actions.can_publish && <button className="portal-preview-button primary" type="button" disabled={busy} onClick={()=>setConfirmation("publish")}><PreviewActionIcon name="publish"/>Publish</button>}
      </> : <>
        {kind==="post"&&actions.can_export&&<button className="portal-preview-button" type="button" disabled={busy} onClick={()=>void downloadPost()}><PreviewActionIcon name="download"/>Download JSON</button>}
        {actions.can_edit && <Link className="portal-preview-button" href={previewHref(editHref,back,searchParams.get("sidebar_status")??undefined,Number(searchParams.get("sidebar_page")||1))}><PreviewActionIcon name="edit"/>{current.status === "pending_review" ? "Withdraw & Edit" : "Edit Post"}</Link>}
        {actions.can_submit && <button className="portal-preview-button primary" type="button" disabled={busy} onClick={()=>setConfirmation("submit")}><PreviewActionIcon name="send"/>Submit for Review</button>}
      </>}
      {actionError && <span className="portal-preview-error" role="alert">{actionError}</span>}
    </div>
  }/><ConfirmDialog open={confirmation!==null} title={confirmation==="submit"?"Submit for review?":confirmation==="approve"?"Approve revision?":confirmation==="approve_publish"?"Approve and publish revision?":"Publish revision?"} message={confirmation==="submit"?"Submit this saved draft for administrator review?":confirmation==="approve"?"Approve this exact submitted version?":current.pendingAdminId?"Publish this approved revision? The competing administrator draft will remain in history for later restoration and comparison.":"Publish this approved submission to the public website?"} confirmText={confirmation==="submit"?"Submit":confirmation==="approve"?"Approve":confirmation==="approve_publish"?"Approve & Publish":"Publish"} cancelText="Cancel" loading={busy} onCancel={()=>setConfirmation(null)} onConfirm={()=>{if(confirmation)void act(confirmation);}}/></>;
}
