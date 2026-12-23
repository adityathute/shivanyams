/* File Location: shivanyams/src/proxy.ts
 * Reference Repositories: shivanya-sdk (sdk-v2, eadf0991; installed core 1.1.0/UI 1.1.1), shivanya-auth (auth-v2, d13f4657; installed 1.0.4), read-only; no direct SDK dependencies.
 * Repository Commit: 020453bb0a1d0640046b62579c433df3a56ab5cd
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Request-only public-data marker; no redirects, auth changes or network calls. UI/SDK/custom/CSS: 0. Browser/build pending.
 */
import { NextResponse, type NextRequest } from "next/server";
import { PORTAL_DATA_REQUEST_HEADER, shouldEmbedPublicPortalData, publicSnapshotCategory } from "./lib/portal-refresh";

import { splitPublicLocale, publicRouteLocale, PUBLIC_LOCALE_HEADER } from "./lib/public-locale";

export function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const originalPath = request.nextUrl.pathname.replace(/\/+$/, "") || "/";
  const localized = process.env.NEXT_PUBLIC_PORTAL_LOCALIZED_ROUTES === "1" ? splitPublicLocale(originalPath) : null;
  requestHeaders.delete(PUBLIC_LOCALE_HEADER);
  const routeLocale = process.env.NEXT_PUBLIC_PORTAL_LOCALIZED_ROUTES === "1" ? publicRouteLocale(originalPath) : null;
  if (routeLocale) requestHeaders.set(PUBLIC_LOCALE_HEADER, routeLocale);
  const path = localized && localized.locale !== "en" ? localized.path : originalPath;
  requestHeaders.set(PORTAL_DATA_REQUEST_HEADER,
    shouldEmbedPublicPortalData(path)
      ? path === "/" ? "home" : publicSnapshotCategory(path) ?? "load"
      : "skip");
  if (localized && localized.locale !== "en") {
    const target = request.nextUrl.clone();
    target.pathname = path;
    const response = NextResponse.rewrite(target, { request: { headers: requestHeaders } });
    // Keep all localized routes out of search until the translation and SEO rollout is approved.
    response.headers.set("X-Robots-Tag", "noindex, follow");
    return response;
  }
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/admin/:path*", "/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
