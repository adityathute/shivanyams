"use client";
import { ManagementPageSkeleton } from "@/components/admin/ManagementPageSkeleton";

import { StatisticsAccess } from "./StatisticsAccess";
import { StatisticsCards } from "./StatisticsCards";

export function StatisticsPageClient() {
  return <StatisticsAccess loadingFallback={<ManagementPageSkeleton kind="statistics"/>}>{accountId => <StatisticsCards key={accountId} accountId={accountId} />}</StatisticsAccess>;
}
