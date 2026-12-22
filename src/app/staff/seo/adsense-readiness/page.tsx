"use client";
import { useAuth } from "shivanya-auth";
import { AdsenseReadinessPanel } from "../../../../components/admin/AdsenseReadinessPanel";
import { AdminLoadingSkeleton } from "../../../../components/admin/AdminLoadingSkeleton";
import "../../../admin/seo/content-audit/content-audit.css";
import "../../../admin/statistics/statistics.css";

export default function StaffAdsenseReadinessPage(){
  const {user,loading,isAuthenticated}=useAuth();
  if(loading)return <AdminLoadingSkeleton fullPage/>;
  if(!isAuthenticated||!user)return null;
  return <main className="admin-page statistics-workspace"><div className="admin-shell"><AdsenseReadinessPanel key={String(user.id)} staff/></div></main>;
}
