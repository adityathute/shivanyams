"use client";
import {useEffect,useState} from "react";
import {useAuth} from "shivanya-auth";
import {AchievementLoadingSkeleton} from "../../../components/achievements/AchievementLoadingSkeleton";
import {AchievementsDashboard} from "../../../components/achievements/AchievementsDashboard";
import {authenticatedFetch} from "../../../lib/authenticated-fetch";
import {getPortalApiUrl} from "../../../components/portal/category/CategoryGrid";
import type {Scope} from "../../../components/achievements/achievement-types";
import "../../../styles/legacy/app/admin/admin.css";

export default function StaffAchievements(){
 const {user,loading,isAuthenticated}=useAuth();
 const accountId=!loading&&isAuthenticated&&user?String(user.id):null;
 const [result,setResult]=useState<{account:string;scopes:Scope[];error:string}|null>(null);
 useEffect(()=>{
  if(!accountId)return;
  const controller=new AbortController();
  void(async()=>{try{
   const response=await authenticatedFetch(getPortalApiUrl("achievements/inbox/"),{signal:controller.signal,cache:"no-store"});
   if(!response.ok)throw new Error("Achievement access unavailable.");
   const data=await response.json();
   const scopes:Scope[]=Array.isArray(data.scopes)?data.scopes.filter((value:unknown):value is Scope=>value==="website"||value==="team"||value==="personal"):[];
   if(!scopes.length)throw new Error("Achievement scope unavailable.");
   if(!controller.signal.aborted)setResult({account:accountId,scopes,error:""});
  }catch(error){if(!controller.signal.aborted)setResult({account:accountId,scopes:[],error:error instanceof Error?error.message:"Achievement access unavailable."});}})();
  return()=>controller.abort();
 },[accountId]);
 if(loading)return <AchievementLoadingSkeleton fullPage/>;
 if(!accountId)return null;
 if(result?.account!==accountId)return <AchievementLoadingSkeleton fullPage/>;
 return <main className="admin-page"><div className="admin-shell">{result.error?<p role="alert" className="admin-error">{result.error}</p>:<AchievementsDashboard key={accountId} accountId={accountId} admin={false} scopes={result.scopes}/>}</div></main>;
}
