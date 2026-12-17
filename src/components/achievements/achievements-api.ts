import { API_URL } from "../portal/category/CategoryGrid";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import type { Report, Scope } from "./achievement-types";
const endpoint = API_URL + "/achievements/";
async function decode(response:Response):Promise<Report> {
  if (!response.ok) throw new Error(response.status === 403 ? "Achievement access is not available." : "Unable to load achievements (" + response.status + ").");
  return response.json() as Promise<Report>;
}
export async function getAchievements(scope:Scope,owner:string,signal:AbortSignal,page=1) {
  const query = new URLSearchParams({scope,page:String(page)});
  if (scope === "personal" && owner) query.set("owner",owner);
  return decode(await authenticatedFetch(endpoint + "?" + query,{cache:"no-store",signal}));
}
export async function refreshWebsiteAchievements(signal:AbortSignal) {
  return decode(await authenticatedFetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:"{}",signal,cache:"no-store"}));
}

export async function acknowledgeAchievements(ids:number[],signal:AbortSignal) {
  const response=await authenticatedFetch(endpoint+"acknowledge/",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ids}),signal,cache:"no-store"});
  if(!response.ok)throw new Error("Unable to acknowledge achievements ("+response.status+").");
}
