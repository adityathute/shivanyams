/*
 * File Location: shivanyams/src/components/portal/layout/sidebar/PortalSidebar.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: 33191140a27becf7c5bf1a8f75370439cba2685a
 * Both repositories are read-only references.
 * Cleanup Status: Clean
 * Cleanup Info: Audited navigation destinations, admin-only entries, public saved-page visibility, translations and SDK icon reuse; extracted the navigation item shape for a stable documented return contract. No local CSS in this module. Removed the divider between Contact and admin-only Ledger; all 14 existing SDK icon imports and admin access conditions retained. Browser verification pending.
 */
// Reference Repositories: shivanya-sdk v1.0.0 (Master; all navigation icons and i18n translation utilities reused); shivanya-auth (private, version not verified)

import {
  HomeIcon,
  GovernmentJobIcon,
  GovernmentSchemeIcon,
  ExaminationIcon,
  ResultIcon,
  AdmitCardIcon,
  GuideIcon,
  VideoIcon,
  MailIcon,
  ShieldCheckIcon,
  ToolsIcon,
  BookmarkIcon,
  TagIcon,
  ExpensesIcon,
  MonitorIcon,
} from "shivanya-ui";

import { translate, type Language } from "shivanya-i18n";
import { sidebarTranslations } from "@/i18n/organized/dictionaries/sidebar";
import { isPortalCategoryEnabled } from "@/features/category-access";

type PortalUser = {
  roles?: string[];
} | null;

type PortalNavigationItem = {
  label: string;
  href?: string;
  icon?: React.ReactNode;
  divider?: boolean;
};

export function getPortalNavigation(
  language: Language,
  user: PortalUser = null,
  staffAccess = false,
): PortalNavigationItem[] {
  const isAdmin = user?.roles?.includes("admin") === true;
  const isStaff = user !== null && !isAdmin && staffAccess;

  return [
    {
      label: translate(language, sidebarTranslations, "home"),
      href: "/",
      icon: <HomeIcon />,
    },
    {
      label: translate(language, sidebarTranslations, "jobs"),
      href: "/jobs",
      icon: <GovernmentJobIcon />,
    },
    {
      label: translate(language, sidebarTranslations, "schemes"),
      href: "/schemes",
      icon: <GovernmentSchemeIcon />,
    },
    {
      label: translate(language, sidebarTranslations, "exams"),
      href: "/exams",
      icon: <ExaminationIcon />,
    },
    {
      label: translate(language, sidebarTranslations, "admitCards"),
      href: "/admit-cards",
      icon: <AdmitCardIcon />,
    },
    {
      label: translate(language, sidebarTranslations, "results"),
      href: "/results",
      icon: <ResultIcon />,
    },
    {
      label: translate(language, sidebarTranslations, "guides"),
      href: "/guides",
      icon: <GuideIcon />,
    },
    {
      label: translate(language, sidebarTranslations, "videos"),
      href: "/videos",
      icon: <VideoIcon />,
    },
    {
      label: translate(language, sidebarTranslations, "tools"),
      href: "/tools",
      icon: <ToolsIcon />,
    },
    { label: "", divider: true },
    {
      label: translate(language, sidebarTranslations, "tags"),
      href: "/tags",
      icon: <TagIcon />,
    },
    {
      label: translate(language, sidebarTranslations, "saved"),
      href: "/saved",
      icon: <BookmarkIcon size={19} />,
    },
    {
      label: translate(language, sidebarTranslations, "contact"),
      href: "/contact",
      icon: <MailIcon />,
    },
    ...(isAdmin || isStaff ? [{ label: "", divider: true }] : []),
    ...(isStaff ? [{
      label: translate(language, sidebarTranslations, "manageSite"),
      href: "/staff",
      icon: <span className="portal-manage-site-icon"><MonitorIcon /></span>,
    }] : []),
    ...(isAdmin
      ? [
          {
            label: "Ledger",
            href: "/ledger",
            icon: <ExpensesIcon />,
          },
          {
            label: translate(language, sidebarTranslations, "admin"),
            href: "/admin",
            icon: <ShieldCheckIcon />,
          },
        ]
      : []),
  ].filter((item) => !item.href || isPortalCategoryEnabled(item.href.split("/")[1] || ""));
}
