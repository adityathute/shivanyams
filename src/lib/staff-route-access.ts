/** UI route gate only. Every private staff API independently verifies access. */
export function staffRouteAccess(
  pathname: string | null,
  loading: boolean,
  accountId: string | null,
  checkKey: string,
  access: { accountId: string; checkKey: string; available: boolean } | null,
): "public" | "checking" | "allowed" | "redirect" {
  if (pathname !== "/staff" && !pathname?.startsWith("/staff/")) return "public";
  if (loading) return "checking";
  if (!accountId) return "redirect";
  if (!access || access.accountId !== accountId || access.checkKey !== checkKey) return "checking";
  return access.available ? "allowed" : "redirect";
}
