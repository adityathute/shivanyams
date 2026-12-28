"use client";
import { ManagementPageSkeleton } from "@/components/admin/ManagementPageSkeleton";
import { StatisticsAccess } from "../../statistics/StatisticsAccess";
import { AdsenseReadinessPanel } from "../../../../components/admin/AdsenseReadinessPanel";
import "../content-audit/content-audit.css";

export default function AdminAdsenseReadinessPage(){
  return <StatisticsAccess loadingFallback={<ManagementPageSkeleton kind="adsense"/>}>{accountId=><AdsenseReadinessPanel key={accountId}/>}</StatisticsAccess>;
}
