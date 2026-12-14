import { Suspense } from "react";
import { AdminLoadingSkeleton } from "../../../components/admin/AdminLoadingSkeleton";
import { StatisticsPageClient } from "./StatisticsPageClient";

export default function StatisticsPage() {
  return <Suspense fallback={<AdminLoadingSkeleton fullPage />}><StatisticsPageClient /></Suspense>;
}
