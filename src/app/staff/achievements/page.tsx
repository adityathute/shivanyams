"use client";
import { useAuth } from "shivanya-auth";
import { AdminLoadingSkeleton } from "../../../components/admin/AdminLoadingSkeleton";
import { AchievementsDashboard } from "../../../components/achievements/AchievementsDashboard";
import "../../../styles/legacy/app/admin/admin.css";
export default function StaffAchievements() {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <AdminLoadingSkeleton fullPage />;
  if (!isAuthenticated || !user) return null;
  return <main className="admin-page"><div className="admin-shell"><AchievementsDashboard key={String(user.id)} accountId={String(user.id)} admin={false} /></div></main>;
}
