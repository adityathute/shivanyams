import { notFound } from "next/navigation";
import { isCommandInventoryMetric } from "../../statistics/statistics-navigation";
import { CommandInventoryClient } from "../CommandInventoryClient";

export default async function InventoryPage({ params }: { params: Promise<{ metric: string }> }) {
  const { metric } = await params;
  if (!isCommandInventoryMetric(metric)) notFound();
  return <CommandInventoryClient metric={metric}/>;
}
