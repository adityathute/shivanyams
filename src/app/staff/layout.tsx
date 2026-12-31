import ManagementLayout from "@/components/admin/ManagementLayout";
import "../admin/management-compact.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Manage Site",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function StaffLayout({ children }: { children: ReactNode }) {
  return <ManagementLayout workspace="staff">{children}</ManagementLayout>;
}
