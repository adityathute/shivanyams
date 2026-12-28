// ZIP32 writer for browser-only JSON exports. No filesystem, network or dependencies.
const MAX_RAW = 256 * 1024 * 1024;
const MAX_ZIP = 128 * 1024 * 1024;
const MAX_FILES = 20010;
const encoder = new TextEncoder();
const table = Uint32Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);
  return n>>>0;
});
export function crc32(bytes){
  let crc=0xffffffff;
  for(const byte of bytes)crc=(crc>>>8)^table[(crc^byte)&255];
  return (crc^0xffffffff)>>>0;
}
async function compress(bytes){
  // Older browsers may not support raw DEFLATE. A stored ZIP is still valid.
  let stream;
  try{stream=new CompressionStream("deflate-raw");}catch{return {method:0,blob:new Blob([bytes])};}
  const blob=await new Response(new Blob([bytes]).stream().pipeThrough(stream)).blob();
  return blob.size<bytes.byteLength?{method:8,blob}:{method:0,blob:new Blob([bytes])};
}
function header(size,signature){
  const bytes=new Uint8Array(size);
  const view=new DataView(bytes.buffer);
  view.setUint32(0,signature,true);
  return {bytes,view};
}
export class JsonZip {
  constructor(bundle=false){
    this.bundle=bundle;
    this.local=[];this.central=[];this.names=new Set();this.offset=0;this.centralSize=0;this.raw=0;this.finished=false;
  }
  async add(name,document){
    if(this.bundle){
      if(!["reports/content-audit.json","reports/adsense-readiness.json","reports/statistics.json","manifest.json"].includes(name)||!document||typeof document!=="object"||Array.isArray(document))throw new Error("Invalid bundle report.");
      return this.write(name,encoder.encode(JSON.stringify(document,null,2)));
    }
    if(this.finished||this.names.size>=MAX_FILES)throw new Error("Archive file limit reached.");
    if(typeof name!=="string"||name.includes(String.fromCharCode(0))||!/^([a-z-]+)\/[1-9]\d*-[^/\\]+\.json$/u.test(name)&&!/^reports\/(?:individual\/[1-9]\d*-report|combined-seo-report|combined-audit-report|combined-adsense-readiness|combined-issues|export-summary)\.json$/u.test(name)&&name!=="AI-INSTRUCTIONS.md"||this.names.has(name))throw new Error("Invalid or duplicate export filename.");
    if(!document||(typeof document!=="object"&&!(name==="AI-INSTRUCTIONS.md"&&typeof document==="string"))||Array.isArray(document))throw new Error("Invalid export document.");
    return this.write(name,encoder.encode(name==="AI-INSTRUCTIONS.md"?document:JSON.stringify(document,null,2)));
  }
  async addArchive(name,blob){
    if(!this.bundle||!["all-posts.zip","schemas-and-ai-instructions.zip"].includes(name)||!(blob instanceof Blob)||blob.size<22||blob.size>MAX_ZIP)throw new Error("Invalid nested ZIP.");
    const magic=new Uint8Array(await blob.slice(0,4).arrayBuffer());
    if(magic[0]!==80||magic[1]!==75||magic[2]!==3||magic[3]!==4)throw new Error("Invalid nested ZIP signature.");
    return this.write(name,new Uint8Array(await blob.arrayBuffer()),true);
  }
  async write(name,data,stored=false){
    if(this.finished||this.names.size>=MAX_FILES||this.names.has(name))throw new Error("Invalid or duplicate export filename.");
    const filename=encoder.encode(name);
    if(filename.length>65535)throw new Error("Export filename is too long.");
    if(this.raw+data.length>MAX_RAW)throw new Error("Export exceeds browser memory limit. Narrow category or status.");
    const crc=crc32(data);
    const {method,blob}=stored?{method:0,blob:new Blob([data])}:await compress(data);
    const localSize=30+filename.length+blob.size;
    const centralSize=46+filename.length;
    if(this.offset+localSize+this.centralSize+centralSize+22>MAX_ZIP)throw new Error("ZIP exceeds 128 MiB. Narrow category or status.");
    const local=header(30,0x04034b50);
    const central=header(46,0x02014b50);
    const date=33; // 1980-01-01, deterministic DOS date.
    local.view.setUint16(4,20,true);
    local.view.setUint16(6,0x800,true);
    local.view.setUint16(8,method,true);
    local.view.setUint16(12,date,true);
    local.view.setUint32(14,crc,true);
    local.view.setUint32(18,blob.size,true);
    local.view.setUint32(22,data.length,true);
    local.view.setUint16(26,filename.length,true);
    central.view.setUint16(4,20,true);
    central.view.setUint16(6,20,true);
    central.view.setUint16(8,0x800,true);
    central.view.setUint16(10,method,true);
    central.view.setUint16(14,date,true);
    central.view.setUint32(16,crc,true);
    central.view.setUint32(20,blob.size,true);
    central.view.setUint32(24,data.length,true);
    central.view.setUint16(28,filename.length,true);
    central.view.setUint32(42,this.offset,true);
    this.local.push(local.bytes,filename,blob);
    this.central.push(central.bytes,filename);
    this.offset+=localSize;this.centralSize+=centralSize;this.raw+=data.length;this.names.add(name);
  }
  finish(expected){
    if(this.finished||!Number.isInteger(expected)||expected<1||this.names.size!==expected)throw new Error("Incomplete export; no ZIP was produced.");
    const end=header(22,0x06054b50);
    end.view.setUint16(8,expected,true);
    end.view.setUint16(10,expected,true);
    end.view.setUint32(12,this.centralSize,true);
    end.view.setUint32(16,this.offset,true);
    this.finished=true;
    const blob=new Blob([...this.local,...this.central,end.bytes],{type:"application/zip"});
    this.local=[];this.central=[];this.names.clear();
    return blob;
  }
}
