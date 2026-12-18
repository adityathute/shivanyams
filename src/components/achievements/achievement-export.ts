import { day, fmt, type Milestone, type Report } from "./achievement-types";

export function download(content:Blob,filename:string) {
  const url=URL.createObjectURL(content);
  const anchor=document.createElement("a");anchor.href=url;anchor.download=filename;anchor.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function csvCell(value:unknown) {
  const raw=String(value??"");
  const safe=/^[\s]*[=+\-@\t\r]/.test(raw)?"'"+raw:raw;
  return '"'+safe.replace(/"/g,'""')+'"';
}
export function exportHistory(report:Report,format:"csv"|"json") {
  const label=Object.fromEntries(report.metrics.map(metric=>[metric.key,metric.title]));
  const rows=report.history.map(row=>({...row,title:label[row.metric]??row.metric}));
  const filename="shivanyams-"+report.scope+"-achievements-page-"+report.page;
  if(format==="json") {
    download(new Blob([JSON.stringify({scope:report.scope,page:report.page,total:report.unlocked,records:rows},null,2)],{type:"application/json"}),filename+".json");return;
  }
  const keys=["id","metric","title","threshold","measured_value","observed_at","achieved_date","tracking_start","elapsed_days","evidence","historical"] as const;
  const csv=[keys.join(","),...rows.map(row=>keys.map(key=>csvCell(row[key])).join(","))].join("\r\n");
  download(new Blob(["\ufeff",csv],{type:"text/csv;charset=utf-8"}),filename+".csv");
}
export function downloadCertificate(record:Milestone,title:string,scope:Report["scope"]="website") {
  const canvas=document.createElement("canvas");canvas.width=1200;canvas.height=800;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Certificate generation is unavailable.");
  ctx.fillStyle="#f8fafc";ctx.fillRect(0,0,1200,800);
  ctx.strokeStyle="#7047b8";ctx.lineWidth=12;ctx.strokeRect(28,28,1144,744);
  ctx.strokeStyle="#d2b15c";ctx.lineWidth=2;ctx.strokeRect(48,48,1104,704);
  ctx.textAlign="center";ctx.fillStyle="#422678";ctx.font="bold 32px sans-serif";ctx.fillText("SHIVANYAMS",600,130);
  ctx.font="bold 44px sans-serif";ctx.fillText("ACHIEVEMENT CERTIFICATE",600,205);
  ctx.fillStyle="#a47718";ctx.font="bold 86px sans-serif";ctx.fillText(fmt(record.threshold),600,335,1000);
  ctx.fillStyle="#243047";ctx.font="bold 30px sans-serif";ctx.fillText(title,600,400,1000);
  ctx.font="24px sans-serif";ctx.fillText(record.achieved_date?"Retained crossing date: "+day(record.achieved_date):"First verified observation: "+day(record.observed_at),600,470,1000);
  ctx.fillText(record.elapsed_days==null?"Exact elapsed time unavailable":fmt(record.elapsed_days)+" calendar days from retained tracking start",600,520,1000);
  ctx.font="20px sans-serif";ctx.fillText("Internal "+scope+" milestone · Record #"+record.id,600,650);
  ctx.fillText("Celebrating verified growth and contributions",600,690);
  canvas.toBlob(blob=>{if(blob)download(blob,"shivanyams-achievement-"+record.id+".png");},"image/png");
}
