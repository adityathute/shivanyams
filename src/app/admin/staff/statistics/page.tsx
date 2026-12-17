import StaffStatisticsPanel from "../../../../components/admin/StaffStatisticsPanel";

export default async function AdminStaffStatisticsPage({ searchParams }: { searchParams: Promise<{ auth_user_id?: string | string[] }> }) {
  const params = await searchParams;
  const identity = typeof params.auth_user_id === "string" ? params.auth_user_id : undefined;
  return <StaffStatisticsPanel admin identity={identity} />;
}
