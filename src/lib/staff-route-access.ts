/** UI route gate only. Every private staff API independently verifies access. */
export function staffRouteAccess(
  pathname: string | null,
  loading: boolean,
  accountId: string | null,
  checkKey: string,
  access: { accountId: string; checkKey: string; available: boolean; permissions?: string[] } | null,
): "public" | "checking" | "allowed" | "redirect" {
  if (pathname !== "/staff" && !pathname?.startsWith("/staff/")) return "public";
  if (loading) return "checking";
  if (!accountId) return "redirect";
  if (!access || access.accountId !== accountId || access.checkKey !== checkKey) return "checking";
  if (!access.available) return "redirect";
  const grants = access.permissions ?? [];
  const route = pathname.replace(/\/+$/, "");
  if (route === "/staff/website-statistics" && !grants.includes("statistics.website")) return "redirect";
  if (route.startsWith("/staff/post-statistics/") && !grants.includes("posts.statistics")) return "redirect";
  if (route === "/staff/revisions" && !grants.some(value => value === "posts.edit_own" || value === "posts.edit_others")) return "redirect";
  if (route === "/staff/editor" && !grants.some(value => ["posts.create","posts.import","posts.edit_own","posts.edit_others"].includes(value))) return "redirect";
  if (route === "/staff/content-hub" && !grants.includes("content_hub.access")) return "redirect";
  if (route === "/staff/seo" && !grants.includes("seo.correct")) return "redirect";
  if (route === "/staff/features/tags" && !grants.includes("tags.view") && !grants.includes("tags.manage.delegated")) return "redirect";
  if (route === "/staff/features/contact-messages" && !grants.includes("contact.summary") && !grants.includes("contact.manage.delegated")) return "redirect";
  if (route === "/staff/features/comments" && !grants.includes("comments.view") && !grants.includes("comments.manage.delegated")) return "redirect";
  if (route === "/staff/features/questions" && !grants.includes("questions.view") && !grants.includes("questions.manage.delegated")) return "redirect";
  if (route === "/staff/features/reports" && !grants.includes("reports.view") && !grants.includes("reports.manage.delegated")) return "redirect";
  return "allowed";
}


/** GA4 is opt-in only after identity and portal-local staff access are resolved.
 * An unsuccessful staff lookup must not be mistaken for a non-staff account. */
export function allowPublicAccountAnalytics(
  loading: boolean,
  authenticated: boolean,
  admin: boolean,
  accountId: string | null,
  checkKey: string,
  access: { accountId: string; checkKey: string; available: boolean; verified?: boolean } | null,
): boolean {
  if (loading || admin) return false;
  if (!authenticated) return accountId === null;
  return accountId !== null && access?.accountId === accountId &&
    access.checkKey === checkKey && access.verified === true && !access.available;
}
