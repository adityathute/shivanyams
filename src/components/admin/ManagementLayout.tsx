import type { ReactNode } from "react";
import "@/styles/legacy/app/admin/admin.css";

export default function ManagementLayout({ children, workspace }: { children: ReactNode; workspace: "admin" | "staff" }) {
  return <div className="management-route" data-workspace={workspace}>
    <div className="management-route-content">{children}</div>
    <footer className="admin-footer">{workspace === "admin" ? "SHIVANYAMS · Content Administration" : "SHIVANYAMS · Content Management"}</footer>
  </div>;
}
