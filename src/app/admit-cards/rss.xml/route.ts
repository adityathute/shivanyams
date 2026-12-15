import { rssResponse } from "../../../lib/rss";
export const dynamic = "force-dynamic";
export function GET(request: Request) { return rssResponse(request, "admit-cards"); }
