import { API_URL } from "../portal/category/CategoryGrid";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import type { Report, Scope } from "./achievement-types";
const endpoint = API_URL + "/achievements/";
async function decode(response:Response):Promise<Report> {
  if (!response.ok) throw new Error(response.status === 403 ? "Achievement access is not available." : "Unable to load achievements (" + response.status + ").");
  return response.json() as Promise<Report>;
}
export async function getAchievements(scope:Scope,owner:string,signal:AbortSignal) {
  const query = new URLSearchParams({scope});
  if (scope === "personal" && owner) query.set("owner",owner);
  return decode(await authenticatedFetch(endpoint + "?" + query,{cache:"no-store",signal}));
}
export async function refreshWebsiteAchievements(signal:AbortSignal) {
  return decode(await authenticatedFetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:"{}",signal,cache:"no-store"}));
}
