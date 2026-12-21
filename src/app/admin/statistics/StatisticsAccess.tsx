"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { AdminLoadingSkeleton } from "../../../components/admin/AdminLoadingSkeleton";
import "../../../styles/legacy/app/admin/admin.css";
import "./statistics.css";

export function StatisticsAccess({ children, loadingFallback }: { children: (accountId: string) => ReactNode; loadingFallback?: ReactNode }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const isAdmin = user?.roles?.includes("admin") === true;
  useEffect(() => {
    if (!loading && !isAdmin) router.replace("/");
  }, [loading, isAdmin, router]);
  if (loading) return loadingFallback ?? <AdminLoadingSkeleton fullPage />;
  if (!isAdmin || !user) return null;
  return <main className="admin-page statistics-workspace"><div className="admin-shell">{children(String(user.id))}</div></main>;
}
