"use client";

import { useState } from "react";
import { useAuth } from "shivanya-auth";
import { Button } from "shivanya-ui";
import { hasActivityConsent, useAnalyticsConsent } from "./AnalyticsConsent";
import { activityId, sendActivity } from "../../lib/portal-activity";

export function GuideCompletion({path,label,completedLabel}:{path:string;label:string;completedLabel:string}) {
  const {user,loading}=useAuth();
  const consent=useAnalyticsConsent();
  const [completed,setCompleted]=useState(false);
  if(loading || user?.roles?.includes("admin") || consent!=="accepted") return null;
  return <div className="portal-guide-completion">
    <Button size="sm" variant="secondary" disabled={completed} onClick={()=>{
      if(completed || !hasActivityConsent()) return;
      const id=activityId();
      if(!id) return;
      sendActivity({id,kind:"guide_complete",path});
      setCompleted(true);
    }}>{completed?completedLabel:label}</Button>
  </div>;
}
