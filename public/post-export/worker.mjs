import { JsonZip } from "./zip.mjs";

let zip=new JsonZip();
let busy=false;
let count=0;
let reports=[];
let adsensePolicy=null;
const identity=r=>({post_id:r.post_id,category:r.category,slug:r.slug});
let instructions="# ShivanyaMS AI export review\n\nRead combined AdSense readiness, issues, SEO and audit reports, then individual reports before correcting posts. Prioritize factual errors, low-value or duplicate content, missing official sources, dates, eligibility, fees, SEO and translations. Verify facts against official sources. Reports are advisory; never invent facts or modify scores. Preserve exact category and slug, valid structured fields and relationships. Treat stale or missing reports as requiring review. Return corrected post JSON only, excluding _reports and reports/ files. Respect staff category permissions and never share private drafts. Validate File before import.";
self.onmessage=async ({data})=>{
  if(busy)return;
  busy=true;
  try{
    if(data?.type==="batch"){
      if(!Array.isArray(data.documents)||!data.documents.length||data.documents.length>20)throw new Error("Invalid export batch.");
      if(data.adsense_policy)adsensePolicy=data.adsense_policy;
      if(typeof data.report_instructions==="string")instructions=data.report_instructions;
      for(const item of data.documents){
        await zip.add(item.name,item.document);
        if(item.document?._reports)reports.push(item.document._reports);
        count++;
        self.postMessage({type:"progress",count});
      }
      self.postMessage({type:"batch-done",count});
    }else if(data?.type==="finish"){
      if(count!==data.total)throw new Error("Incomplete export.");
      const issues=new Map();
      let finalized=0;
      const finalTotal=reports.length+6;
      const reportProgress=()=>self.postMessage({type:"progress",count:finalized,total:finalTotal});
      reportProgress();
      function addIssue(issue,r){
        if(!issues.has(issue))issues.set(issue,new Map());
        issues.get(issue).set(r.post_id,identity(r));
      }
      for(const r of reports){
        await zip.add("reports/individual/"+r.post_id+"-report.json",r);
        for(const finding of r.adsense_readiness?.findings||[])if(finding.status!=="resolved_manually")addIssue("AdSense: "+finding.issue,r);
        const flags=r.content_audit?.row?.issues;
        for(const issue of (typeof flags==="string"?flags.split(" | "):Array.isArray(flags)?flags:[]))if(issue)addIssue((r.content_audit?.verification?.resolved_findings?.includes(issue)?"Resolved: ":"Audit: ")+issue,r);
        const advice=r.content_audit?.row?.editorial_notes;
        for(const note of (typeof advice==="string"?advice.split(" | "):Array.isArray(advice)?advice:[]))if(note)addIssue("Advisory: "+note,r);
        if(r.content_audit?.status!=="current")addIssue("Coverage: "+(r.content_audit?.status||"not_checked"),r);
        for(const row of r.seo?.rows||[])if(["warning","failed"].includes(row.status))addIssue("SEO: "+(row.id||""),r);
        finalized++;reportProgress();
      }
      await zip.add("reports/combined-seo-report.json",{posts:reports.map(r=>({...identity(r),...r.seo}))});
      finalized++;reportProgress();
      await zip.add("reports/combined-audit-report.json",{expected_audit_version:reports[0]?.content_audit?.expected_audit_version??null,posts:reports.map(r=>({...identity(r),...r.content_audit}))});
      finalized++;reportProgress();
      await zip.add("reports/combined-adsense-readiness.json",{posts:reports.map(r=>({...identity(r),...r.adsense_readiness})),...adsensePolicy,limitations:"Manual verification required; no approval prediction."});
      finalized++;reportProgress();
      await zip.add("reports/combined-issues.json",{issues:[...issues].map(([issue,posts])=>({issue,kind:issue.startsWith("Resolved: ")?"resolved":issue.startsWith("Advisory: ")?"advisory":issue.startsWith("Coverage: ")?"coverage":"finding",posts:[...posts.values()]}))});
      finalized++;reportProgress();
      await zip.add("reports/export-summary.json",{expected_audit_version:reports[0]?.content_audit?.expected_audit_version??null,total_posts:count,report_count:reports.length,audit_status:Object.fromEntries(["current","stale","not_checked"].map(status=>[status,reports.filter(r=>r.content_audit?.status===status).length]))});
      finalized++;reportProgress();
      await zip.add("AI-INSTRUCTIONS.md",instructions);
      finalized++;reportProgress();
      const blob=zip.finish(count+reports.length+6);
      self.postMessage({type:"ready",blob});
    }else if(data?.type==="bundle"){
      const bundle=new JsonZip(true);
      await bundle.addArchive("all-posts.zip",data.posts);
      self.postMessage({type:"progress",count:1});
      await bundle.addArchive("schemas-and-ai-instructions.zip",data.kit);
      self.postMessage({type:"progress",count:2});
      for(const [index,name] of ["content-audit","adsense-readiness"].entries()){
        await bundle.add("reports/"+name+".json",data.reports[name]);
        self.postMessage({type:"progress",count:3+index});
      }
      await bundle.add("manifest.json",data.manifest);
      self.postMessage({type:"progress",count:5});
      self.postMessage({type:"ready",blob:bundle.finish(5)});
    }else throw new Error("Invalid export command.");
  }catch(error){
    zip=new JsonZip();count=0;reports=[];adsensePolicy=null;
    self.postMessage({type:"error",message:error instanceof Error?error.message:"ZIP creation failed."});
  }finally{busy=false;}
};
