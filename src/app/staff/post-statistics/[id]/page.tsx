"use client";

import { ResponsiveNumber } from "../../../../components/admin/ResponsiveNumber";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { API_URL } from "../../../../components/portal/category/CategoryGrid";
import { adminFetch } from "../../../admin/admin-utils";
import "../../../../styles/legacy/app/admin/admin.css";

type Stats = {title:string;views:number;recorded_views:number;visitor_identities:number;likes:number;dislikes:number;comments:number;shares:number;saves:number};
export default function PostStatisticsPage() {
  const {id} = useParams<{id:string}>();
  const router = useRouter();
  const [result,setResult] = useState<{id:string;stats?:Stats;error?:string}|null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void adminFetch(API_URL + "/staff/posts/" + encodeURIComponent(id) + "/statistics/",{cache:"no-store",signal:controller.signal}).then(async response => {
      if (controller.signal.aborted) return;
      if ([401,403,404].includes(response.status)) {router.replace("/staff");return;}
      if (!response.ok) throw new Error("Statistics unavailable.");
      const stats:Stats = await response.json();
      if (!controller.signal.aborted) setResult({id,stats});
    }).catch(error => {if (!controller.signal.aborted) setResult({id,error:String(error)});});
    return () => controller.abort();
  },[id,router]);
  const current = result?.id === id ? result : null;
  const stats = current?.stats;
  const metrics = stats ? [["Total views",stats.views],["Recorded view events",stats.recorded_views],["Recorded visitor identities",stats.visitor_identities],["Likes",stats.likes],["Dislikes",stats.dislikes],["Comments",stats.comments],["Shares",stats.shares],["Saves",stats.saves]] as const : [];
  return <main className="admin-page"><div className="admin-shell"><header className="admin-topbar"><div><h1>Post Statistics</h1><p>{stats?.title}</p></div><Link className="admin-secondary-button" href="/staff">Back</Link></header>{!stats ? <p role="status">{current?.error || "Loading statistics..."}</p> : <section className="admin-stats">{metrics.map(([label,value]) => <article className="admin-stat-card admin-stat-content" key={label}><span>{label}</span><strong><ResponsiveNumber value={value}/></strong></article>)}</section>}<p>Aggregate statistics only. Visitor identities are recorded identifiers, not distinct people.</p></div></main>;
}
