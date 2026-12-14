"use client";

import { StatisticsAccess } from "./StatisticsAccess";
import { StatisticsCards } from "./StatisticsCards";

export function StatisticsPageClient() {
  return <StatisticsAccess>{accountId => <StatisticsCards key={accountId} accountId={accountId} />}</StatisticsAccess>;
}
