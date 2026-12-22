"use client";
import { StatisticsAccess } from "../../statistics/StatisticsAccess";
import { AdsenseReadinessPanel } from "../../../../components/admin/AdsenseReadinessPanel";
import "../content-audit/content-audit.css";

export default function AdminAdsenseReadinessPage(){
  return <StatisticsAccess>{accountId=><AdsenseReadinessPanel key={accountId}/>}</StatisticsAccess>;
}
