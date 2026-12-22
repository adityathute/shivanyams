"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "shivanya-auth";
import PostEditor, { PostEditorSkeleton, type StaffEditorConfig } from "../../../components/admin/PostEditor";
import { adminFetch } from "../../admin/admin-utils";
import { safeDashboardReturn } from "../../../lib/preview-navigation";
import { API_URL } from "../../../components/portal/category/CategoryGrid";

type Loaded = {kind:string; config:StaffEditorConfig};
async function get(path:string,signal:AbortSignal) {
  const response=await adminFetch(API_URL+path,{signal,cache:"no-store"});
  const data=await response.json();
  if(!response.ok) throw new Error(typeof data.detail==="string"?data.detail:JSON.stringify(data));
  return data;
}
function Editor() {
  const {user,loading,isAuthenticated}=useAuth();
  const params=useSearchParams();
  const id=params.get("submission");
  const target=params.get("target");
  const key=String(user?.id??"")+":"+id+":"+target;
  const [result,setResult]=useState<{key:string;data?:Loaded;error?:string}|null>(null);
  useEffect(()=>{
    if(loading||!isAuthenticated||!user) return;
    const controller=new AbortController();
    async function load(){
      try{
        const dashboard=await get("/staff/dashboard/",controller.signal);
        const grants:string[]=dashboard.configured_permissions??[];
        const categories:string[]=dashboard.categories??[];
        const config:StaffEditorConfig={categories,canSubmit:grants.includes("posts.submit"),canImport:grants.includes("posts.import"),canExport:grants.includes("posts.export")};
        let kind=categories[0];
        if(id){
          if(!/^\d+$/.test(id)) throw new Error("Invalid submission.");
          const item=await get("/staff/submissions/"+id+"/?editor=1",controller.signal);
          if(!item.editor_actions?.can_edit) throw new Error("This submission is not editable. Open its preview or review feedback.");
          kind=item.category;
          Object.assign(config,{initialPost:item.editor_post,submissionId:item.id,revision:item.revision,targetId:item.target_post_id||undefined,status:item.status,contentVersion:item.content_version,events:item.events,reviewNote:item.review_note,canSubmit:item.editor_actions.can_submit,canExport:item.editor_actions.can_export});
        }else if(target){
          if(!/^\d+$/.test(target)) throw new Error("Invalid revision source.");
          const source=await get("/staff/revision-source/"+target+"/?editor=1",controller.signal);
          kind=source.document.category;
          Object.assign(config,{initialPost:source.editor_post,targetId:Number(target),baseToken:source.base_token});
        }else if(!grants.includes("posts.create")) throw new Error("Create posts permission is required.");
        if(!kind||!categories.includes(kind)) throw new Error("Category access is required.");
        if(!controller.signal.aborted) setResult({key,data:{kind,config}});
      }catch(error){if(!controller.signal.aborted)setResult({key,error:error instanceof Error?error.message:"Unable to open editor."});}
    }
    void load();return()=>controller.abort();
  },[loading,isAuthenticated,user,id,target,key]);
  if(!loading&&!isAuthenticated)return <p>Sign in to access the staff editor.</p>;
  if(result?.key!==key)return <PostEditorSkeleton/>;
  if(!result.data)return <main className="post-editor-page"><div className="post-editor-shell"><p role="alert">{result.error}</p><Link href={safeDashboardReturn(params.get("back"),true,"/staff/submissions")} className="management-back-button"><span aria-hidden="true">←</span><span className="management-back-full">Back to Manage Site / Submissions</span><span className="management-back-short">Back</span></Link></div></main>;
  return <PostEditor key={key} initialKind={result.data.kind} staffEditor={result.data.config} returnHref={params.get("back")} sidebarStatus={params.get("sidebar_status")??undefined} sidebarPage={Number(params.get("sidebar_page")||1)}/>;
}
export default function StaffEditorPage(){return <Suspense fallback={<PostEditorSkeleton/>}><Editor/></Suspense>;}
