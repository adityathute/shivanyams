"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "shivanya-auth";
import { ArrowLeftIcon, UsersIcon } from "shivanya-ui";
import { AdminLoadingSkeleton } from "../../../components/admin/AdminLoadingSkeleton";
import "../../../styles/legacy/app/admin/admin.css";
import "../../../styles/legacy/app/admin/staff/staff.css";

const PLANNED_ROLES = [
  { name: "Owner", scope: "Full system access" },
  { name: "Admin", scope: "Website administration" },
  { name: "Editor", scope: "Create, edit and review posts" },
  { name: "Publisher", scope: "Approve and publish posts" },
  { name: "Moderator", scope: "Manage comments, questions and reports" },
  { name: "Content Collector", scope: "Collect notifications and prepare JSON" },
] as const;

export default function StaffPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const isAdmin = user?.roles?.includes("admin") === true;

  useEffect(() => {
    if (!loading && !isAdmin) router.replace("/");
  }, [loading, isAdmin, router]);

  if (loading) return <AdminLoadingSkeleton fullPage />;
  if (!isAdmin) return null;

  return (
    <main className="admin-page staff-admin">
      <div className="admin-shell">
        <header className="admin-topbar">
          <div>
            <span className="admin-eyebrow">SHIVANYAMS TEAM MANAGEMENT</span>
            <h1>Staff</h1>
            <p>Prepare role-based access for your website team.</p>
          </div>
          <div className="admin-top-actions staff-header-actions">
            <Link href="/admin" className="admin-secondary-button"><ArrowLeftIcon size={16} /><span>Back to dashboard</span></Link>
          </div>
        </header>

        <section className="admin-post-panel">
          <div className="admin-panel-heading">
            <div>
              <h2 className="staff-panel-title"><UsersIcon size={18} /> Staff management</h2>
              <p>Setup pending — staff invitations and role assignment are not enabled.</p>
            </div>
          </div>
          <div className="staff-panel-copy">
            <p>Staff accounts will use Shivanya Auth. No staff permissions are granted from this page. Account invitations, activation, category permissions and activity history require a separate implementation with backend authorization.</p>
          </div>
        </section>

        <section className="admin-post-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Planned roles</h2>
              <p>Proposed access scopes only; these are not active permission assignments.</p>
            </div>
          </div>
          <div className="admin-table-wrap staff-role-table-wrap" role="region" aria-label="Planned staff roles" tabIndex={0}>
            <table className="admin-post-table staff-role-table">
              <thead><tr><th scope="col">Role</th><th scope="col">Planned access</th></tr></thead>
              <tbody>
                {PLANNED_ROLES.map(role => <tr key={role.name}><td>{role.name}</td><td>{role.scope}</td></tr>)}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
