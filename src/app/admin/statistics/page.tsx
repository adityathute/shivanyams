/* File Location: shivanyams/src/app/admin/statistics/page.tsx
 * References: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2), read-only.
 * Repository Commit: 8b993e69c9657264ad14a587643cff1848b454ca
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Reuses AdminDashboard authorization and analytics; SDK UI: 0; app-local UI: AdminDashboard (1); CSS: 0. Runtime pending.
 */
import AdminDashboard from "../AdminDashboard";

export default function StatisticsPage() {
  return <AdminDashboard statisticsMode />;
}
