import { day, fmt, type Milestone, type Report } from "./achievement-types";
import { achievementPalettes, achievementTier, achievementTierLabel } from "./achievement-medal";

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
const W=1200,H=800;
const scopeLabels={website:"Website",team:"Team",personal:"Personal / Staff"} as const;

function centered(ctx:CanvasRenderingContext2D,text:string,y:number,font:string,color:string,maxWidth=1000){
  ctx.textAlign="center";ctx.fillStyle=color;ctx.font=font;ctx.fillText(text,W/2,y,maxWidth);
}
function polygon(ctx:CanvasRenderingContext2D,points:number[][],fill:string|CanvasGradient){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();
}
function titleLines(ctx:CanvasRenderingContext2D,title:string,width:number){
  const words=title.trim().split(/\s+/);let size=30;
  for(;size>=16;size-=2){
    ctx.font="600 "+size+"px sans-serif";
    const lines:string[]=[];let current="";
    for(const word of words){
      if(current&&ctx.measureText(current+" "+word).width>width){lines.push(current);current="";}
      if(ctx.measureText(word).width>width){
        if(current){lines.push(current);current="";}
        let part="";for(const char of word){if(part&&ctx.measureText(part+char).width>width){lines.push(part);part="";}part+=char;}current=part;
      }else current+=(current?" ":"")+word;
    }
    if(current)lines.push(current);
    if(lines.length<=3)return {lines,size};
  }
  // All actual metric names fit the layout; fail explicitly rather than clip a future oversized title.
  throw new Error("Achievement title is too long for the certificate.");
}
async function medalImage(svg:SVGSVGElement):Promise<HTMLImageElement>{
  // Use the actual displayed trophy (including the tier-specific frame and gradients).
  const copy=svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("width","280");copy.setAttribute("height","312");
  const xml=new XMLSerializer().serializeToString(copy);
  const url=URL.createObjectURL(new Blob([xml],{type:"image/svg+xml;charset=utf-8"}));
  try{
    return await new Promise<HTMLImageElement>((resolve,reject)=>{
      const image=new Image();
      image.onload=()=>resolve(image);
      image.onerror=()=>reject(new Error("Achievement trophy could not be rendered."));
      image.src=url;
    });
  }finally{URL.revokeObjectURL(url);}
}

function laurel(ctx:CanvasRenderingContext2D,x:number,side:number,color:string){
  ctx.save();ctx.translate(x,286);ctx.scale(side,1);ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(52,-31,43,-105);ctx.stroke();
  for(let i=0;i<7;i++){
    const lx=12+i*5,ly=-12-i*12;
    ctx.beginPath();ctx.ellipse(lx+8,ly,5,12,.7,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.ellipse(lx-4,ly-7,5,11,-.6,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}

export async function downloadCertificate(record:Milestone,title:string,scope:Report["scope"],svg:SVGSVGElement) {
  const tier=achievementTier(record.threshold),metal=achievementPalettes[tier];
  const medal=await medalImage(svg);
  const canvas=document.createElement("canvas");canvas.width=2400;canvas.height=1600;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Certificate generation is unavailable.");
  ctx.scale(2,2);
  const paper=ctx.createLinearGradient(0,0,W,H);paper.addColorStop(0,"#ffffff");paper.addColorStop(.68,"#faf8ff");paper.addColorStop(1,metal.light);
  ctx.fillStyle=paper;ctx.fillRect(0,0,W,H);
  const ribbon=ctx.createLinearGradient(0,0,W,H);ribbon.addColorStop(0,metal.light);ribbon.addColorStop(.45,metal.dark);ribbon.addColorStop(1,metal.middle);
  polygon(ctx,[[0,0],[370,0],[0,245]],"#39216c");polygon(ctx,[[0,0],[306,0],[0,202]],"#6139a8");
  polygon(ctx,[[W,H],[W-370,H],[W,H-245]],"#39216c");polygon(ctx,[[W,H],[W-306,H],[W,H-202]],"#6139a8");
  polygon(ctx,[[0,239],[362,0],[383,0],[0,253]],ribbon);polygon(ctx,[[W,H-239],[W-362,H],[W-383,H],[W,H-253]],ribbon);
  ctx.strokeStyle=metal.edge;ctx.lineWidth=2;ctx.strokeRect(26,26,W-52,H-52);
  ctx.strokeStyle=metal.middle;ctx.lineWidth=1;ctx.strokeRect(36,36,W-72,H-72);
  centered(ctx,"S H I V A N Y A M S",82,"700 30px sans-serif","#44247b");
  centered(ctx,"CELEBRATING VERIFIED GROWTH",112,"600 15px sans-serif","#64748b");
  const glow=ctx.createRadialGradient(600,219,10,600,219,152);glow.addColorStop(0,metal.middle+"88");glow.addColorStop(1,metal.light+"00");
  ctx.fillStyle=glow;ctx.fillRect(440,125,320,180);
  laurel(ctx,495,-1,metal.dark);laurel(ctx,705,1,metal.dark);
  ctx.drawImage(medal,517,128,166,185);
  centered(ctx,achievementTierLabel(record.threshold).toUpperCase()+" ACHIEVEMENT",329,"700 17px sans-serif",metal.edge);
  centered(ctx,"Certificate of Achievement",378,"700 40px Georgia, serif","#382459");
  centered(ctx,fmt(record.threshold),462,"700 84px sans-serif",metal.edge);
  const {lines,size}=titleLines(ctx,title,1000);
  lines.forEach((line,i)=>centered(ctx,line,500+i*(size+4),"600 "+size+"px sans-serif","#263247",1000));
  const divider=590;ctx.strokeStyle=metal.middle;ctx.beginPath();ctx.moveTo(148,divider);ctx.lineTo(W-148,divider);ctx.stroke();
  ctx.textAlign="center";
  const fact=(x:number,label:string,value:string,color:string)=>{ctx.font="600 13px sans-serif";ctx.fillStyle="#64748b";ctx.fillText(label,x,620,440);ctx.font="700 23px sans-serif";ctx.fillStyle=color;ctx.fillText(value,x,652,440);};
  fact(354,record.achieved_date?"RETAINED CROSSING DATE":"FIRST VERIFIED OBSERVATION",day(record.achieved_date??record.observed_at),"#263247");
  fact(846,"MEASURED TOTAL",fmt(record.measured_value),metal.edge);
  centered(ctx,record.elapsed_days==null?"Exact elapsed time unavailable":fmt(record.elapsed_days)+" calendar days from retained tracking start",688,"17px sans-serif","#64748b");
  centered(ctx,"Internal "+scopeLabels[scope]+" milestone · Record #"+record.id+(record.historical?" · Historical":""),726,"700 17px sans-serif","#44247b");
  centered(ctx,"ONE TEAM · ONE VISION · SHIVANYAMS",752,"600 13px sans-serif","#64748b");
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error("Certificate could not be generated.")),"image/png"));
  download(blob,"shivanyams-achievement-"+record.id+".png");
}
