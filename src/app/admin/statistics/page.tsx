import { Suspense } from "react";
import { ManagementPageSkeleton } from "../../../components/admin/ManagementPageSkeleton";
import { StatisticsPageClient } from "./StatisticsPageClient";

export default function StatisticsPage() {
  return <Suspense fallback={<ManagementPageSkeleton kind="statistics"/>}><StatisticsPageClient /></Suspense>;
}
