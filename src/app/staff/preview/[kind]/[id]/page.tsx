"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { API_URL } from "../../../../../components/portal/category/CategoryGrid";
import { mapPost, type ApiPost, type Item, type ItemType } from "../../../../../components/portal/data/portal-data";
import { PortalPostDetail, type CategorySlug } from "../../../../../components/portal/post/PortalPostDetail";
import { adminFetch } from "../../../../admin/admin-utils";

const types: Record<CategorySlug, ItemType> = { jobs:"job",schemes:"scheme",exams:"examination","admit-cards":"admit",results:"result",guides:"guide",videos:"video",tools:"tool" };
export default function StaffPreviewPage() {
  const {kind,id} = useParams<{kind:string;id:string}>();
  const {user,loading,isAuthenticated} = useAuth();
  const router = useRouter();
  const [result,setResult] = useState<{key:string;category?:CategorySlug;item?:Item;error?:string}|null>(null);
  const key = kind + ":" + id + ":" + String(user?.id ?? "");
  useEffect(() => {
    if (loading || !isAuthenticated || !user) return;
    if (!["post","submission"].includes(kind) || !/^\d+$/.test(id)) {router.replace("/staff");return;}
    const controller = new AbortController();
    async function load() {
      try {
        const response = await adminFetch(API_URL + "/staff/" + (kind === "post" ? "posts/" : "submissions/") + id + "/preview/",{signal:controller.signal,cache:"no-store"});
        if (!response.ok) throw new Error("Preview is unavailable.");
        const post:ApiPost = await response.json();
        const category = post.category?.slug as CategorySlug;
        if (!Object.hasOwn(types,category)) throw new Error("Invalid preview category.");
        if (!controller.signal.aborted) setResult({key,category,item:mapPost(post,types[category])});
      } catch(error) { if (!controller.signal.aborted) setResult({key,error:error instanceof Error ? error.message : "Preview failed."}); }
    }
    void load(); return () => controller.abort();
  },[loading,isAuthenticated,user,kind,id,key,router]);
  const current = result?.key === key ? result : null;
  if (loading || !isAuthenticated) return null;
  if (!current || !current.category || !current.item) return <main className="portal-post-detail"><div className="portal-post-loading">{current?.error || "Loading preview..."}</div></main>;
  return <><div className="admin-version-preview-banner"><span>Staff preview · no public view recorded</span><button type="button" onClick={() => router.push("/staff")}>Back to Manage Site</button></div><PortalPostDetail category={current.category} previewItem={current.item}/></>;
}
