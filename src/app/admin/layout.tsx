import ManagementLayout from "@/components/admin/ManagementLayout";
import "./management-compact.css";
import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function PrivateSectionLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <ManagementLayout workspace="admin">{children}</ManagementLayout>;
}
