/* File Location: shivanyams/src/app/admin/AdminCommandCenter.tsx
 * References: existing Portal layout; SDK UI 1.2.0 / Auth 1.1.0 (read-only).
 * Cleanup Status: Not Reviewed; existing dashboard modules retained; one app-local KPI row extracted.
 */
"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { CommandCenterSkeleton, CommandKpiSkeleton } from "./CommandCenterSkeleton";
import { CommandNumberMotion } from "./CommandNumber";
import { useAdminNotificationCounts } from "@/components/admin/AdminNotificationCount";
import { authenticatedFetch } from "@/lib/authenticated-fetch";
import { getPortalApiUrl } from "@/components/portal/category/CategoryGrid";
import AdminLiveHeader from "./AdminLiveHeader";
import AdminKpiRow, { type CommandSummary } from "./AdminKpiRow";
import { CommandTraffic } from "./CommandTraffic";
import { CommandRevenue } from "./CommandRevenue";
import { CommandActionCenter } from "./CommandActionCenter";
import type { AuditSummary } from "@/lib/admin-audit-actions";
import "./command-center.css";

type Summary = CommandSummary;

function useSummary(account: string | null) {
  const [snapshot, setSnapshot] = useState<{ account: string; data: Summary } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    if (!account) return;
    const controller = new AbortController();
    let running = false;
    async function load() {
      if (running || document.visibilityState !== "visible" || controller.signal.aborted) return;
      running = true;
      setRefreshing(true);
      try {
        const response = await authenticatedFetch(getPortalApiUrl("admin/command-summary/"), { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("Summary unavailable");
        const data = await response.json() as Summary;
        if (!data.inventory || !data.periods?.today || !Array.isArray(data.daily) || !data.checked_at) throw new Error("Invalid summary");
        if (!controller.signal.aborted) { setSnapshot({ account: account!, data }); setError(null); }
      } catch {
        if (!controller.signal.aborted) setError("Summary temporarily unavailable. Open Statistics or retry.");
      } finally {
        running = false;
        if (!controller.signal.aborted) setRefreshing(false);
      }
    }
    void load();
    const timer = window.setInterval(() => void load(), 60000);
    document.addEventListener("visibilitychange", load);
    return () => { controller.abort(); window.clearInterval(timer); document.removeEventListener("visibilitychange", load); };
  }, [account, revision]);
  return { summary: snapshot?.account === account ? snapshot.data : null, refreshing, error, refresh };
}

export default function AdminCommandCenter() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const isAdmin = user?.roles?.includes("admin") === true;
  const account = isAdmin && user?.id != null ? String(user.id) : null;
  const counts = useAdminNotificationCounts(account);
  const { summary, refreshing, error, refresh } = useSummary(account);
  const [completedAudit,setCompletedAudit]=useState<{account:string;audit:AuditSummary}|null>(null);
  const latestAudit=completedAudit?.account===account?completedAudit.audit:null;
  const displayedSummary=summary&&latestAudit&&(!summary.audit?.checked_at||Date.parse(latestAudit.checked_at)>Date.parse(summary.audit.checked_at))?{...summary,audit:latestAudit}:summary;
  useEffect(() => { if (!loading && !isAdmin) router.replace("/"); }, [loading, isAdmin, router]);
  if (loading) return <CommandCenterSkeleton/>;
  if (!isAdmin || !account) return null;
  return <CommandNumberMotion><main className="admin-page"><div className="admin-shell command-center">
    <AdminLiveHeader key={account} account={account}/>
    {error && <p className="command-center-error" role="status">{error}{summary ? " Showing last successful snapshot." : ""}</p>}
    {!summary && !error ? <CommandKpiSkeleton/> : <AdminKpiRow summary={displayedSummary} refreshing={refreshing} error={Boolean(error)}/>}
    <div className="command-center-main">
      <div className="command-center-primary">
        <CommandTraffic key={`traffic-${account}`} account={account}/>
        <CommandRevenue/>
      </div>
      <CommandActionCenter key={`actions-${account}`} account={account} counts={counts} summary={displayedSummary} onAuditComplete={audit=>{setCompletedAudit({account,audit});refresh();}}/>
    </div>
  </div></main></CommandNumberMotion>;
}
