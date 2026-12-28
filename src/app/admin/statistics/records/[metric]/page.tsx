import { Suspense } from "react";
import { notFound } from "next/navigation";
import { StatisticsRecordPageSkeleton } from "../../StatisticsRecordPageSkeleton";
import { StatisticsRecordClient } from "../../StatisticsRecordClient";
import { isRecordKey } from "../../statistics-navigation";

export default async function StatisticsRecordPage({ params }: { params: Promise<{ metric: string }> }) {
  const { metric } = await params;
  if (!isRecordKey(metric)) notFound();
  return <Suspense fallback={<StatisticsRecordPageSkeleton metric={metric}/>}><StatisticsRecordClient metric={metric} /></Suspense>;
}
