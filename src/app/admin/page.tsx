import { redirect } from "next/navigation";
import { safeDashboardReturn } from "@/lib/preview-navigation";
import AdminCommandCenter from "./AdminCommandCenter";

export default async function AdminPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = new URLSearchParams();
  for (const key of ["scope", "q", "category", "status", "active", "changed", "sort", "page", "page_size"]) {
    const value = params[key];
    if (typeof value === "string") filters.set(key, value);
  }
  if (filters.size) redirect(safeDashboardReturn("/admin?" + filters, false, "/admin/posts"));
  return <AdminCommandCenter />;
}
