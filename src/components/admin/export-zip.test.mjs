import test from "node:test";
import assert from "node:assert/strict";
import { inflateRawSync } from "node:zlib";
import { JsonZip, crc32 } from "../../../public/post-export/zip.mjs";

test("browser export is a readable UTF-8 ZIP with valid CRC and offsets",async()=>{
  const zip=new JsonZip();
  const documents=[
    ["jobs/1-first.json",{schema_version:"1.0",category:"jobs",post:{title_en:"Recruitment",title_mr:"भरती",title_hi:"भर्ती"}}],
    ["guides/2-second.json",{schema_version:"1.0",category:"guides",post:{body_en:"Useful content ".repeat(1000)}}],
  ];
  for(const [name,document] of documents)await zip.add(name,document);
  const blob=zip.finish(documents.length);
  assert.equal(blob.type,"application/zip");
  const bytes=Buffer.from(await blob.arrayBuffer());
  const end=bytes.length-22;
  assert.equal(bytes.readUInt32LE(end),0x06054b50);
  assert.equal(bytes.readUInt16LE(end+10),documents.length);
  let offset=bytes.readUInt32LE(end+16);
  const centralStart=offset;
  for(const [name,document] of documents){
    assert.equal(bytes.readUInt32LE(offset),0x02014b50);
    const method=bytes.readUInt16LE(offset+10);
    assert.ok(method===0||method===8);
    assert.equal(bytes.readUInt16LE(offset+8)&0x800,0x800);
    const compressed=bytes.readUInt32LE(offset+20), raw=bytes.readUInt32LE(offset+24);
    const nameLength=bytes.readUInt16LE(offset+28);
    assert.equal(bytes.subarray(offset+46,offset+46+nameLength).toString("utf8"),name);
    const local=bytes.readUInt32LE(offset+42);
    assert.equal(bytes.readUInt32LE(local),0x04034b50);
    const start=local+30+bytes.readUInt16LE(local+26)+bytes.readUInt16LE(local+28);
    const packed=bytes.subarray(start,start+compressed);
    const data=method===8?inflateRawSync(packed):packed;
    assert.equal(data.length,raw);
    assert.equal(crc32(data),bytes.readUInt32LE(offset+16));
    assert.deepEqual(JSON.parse(data.toString("utf8")),document);
    offset+=46+nameLength;
  }
  assert.equal(offset,end);
  assert.equal(offset-centralStart,bytes.readUInt32LE(end+12));
  assert.equal(crc32(Buffer.from("123456789")),0xcbf43926);
});

test("partial, duplicate and unsafe exports are rejected",async()=>{
  const zip=new JsonZip();
  await assert.rejects(zip.add("../unsafe.json",{}),/filename/);
  await zip.add("jobs/1-first.json",{post:{}});
  await assert.rejects(zip.add("jobs/1-first.json",{}),/duplicate/);
  assert.throws(()=>zip.finish(2),/Incomplete/);
  assert.ok(zip.finish(1).size>0);
  assert.throws(()=>zip.finish(1),/Incomplete/);
});

test("full export preserves nested ZIP bytes and rejects unsafe bundle paths",async()=>{
  const inner=new JsonZip();
  await inner.add("jobs/1-first.json",{post:{}});
  const nested=inner.finish(1);
  const bundle=new JsonZip(true);
  await bundle.addArchive("all-posts.zip",nested);
  await assert.rejects(bundle.addArchive("../bad.zip",nested),/Invalid/);
  await assert.rejects(bundle.addArchive("schemas-and-ai-instructions.zip",new Blob(["not a zip".repeat(3)])),/signature/);
  await bundle.addArchive("schemas-and-ai-instructions.zip",nested);
  await assert.rejects(bundle.add("reports/statistics.json",{ok:true}),/Invalid/);
  for(const name of ["content-audit","adsense-readiness"])await bundle.add("reports/"+name+".json",{ok:true});
  await bundle.add("manifest.json",{total:1});
  const result=Buffer.from(await bundle.finish(5).arrayBuffer());
  assert.equal(result.readUInt16LE(result.length-12),5);
  const pos=30+result.readUInt16LE(26);
  assert.deepEqual(result.subarray(pos,pos+nested.size),Buffer.from(await nested.arrayBuffer()));
});

test("full export worker emits five entries without statistics",async()=>{
  const inner=new JsonZip();
  await inner.add("jobs/1-first.json",{post:{}});
  const nested=inner.finish(1);
  const messages=[];
  const original=globalThis.self;
  globalThis.self={postMessage:message=>messages.push(message)};
  try{
    await import("../../../public/post-export/worker.mjs");
    await globalThis.self.onmessage({data:{type:"bundle",posts:nested,kit:nested,reports:{"content-audit":{ok:true},"adsense-readiness":{ok:true}},manifest:{total:1}}});
    const final=messages.at(-1);
    assert.equal(final.type,"ready");
    assert.deepEqual(messages.filter(m=>m.type==="progress").map(m=>m.count),[1,2,3,4,5]);
    const bytes=Buffer.from(await final.blob.arrayBuffer());
    const end=bytes.length-22;
    let offset=bytes.readUInt32LE(end+16);
    const names=[];
    for(let i=0;i<bytes.readUInt16LE(end+10);i++){
      const size=bytes.readUInt16LE(offset+28);
      names.push(bytes.subarray(offset+46,offset+46+size).toString("utf8"));
      offset+=46+size+bytes.readUInt16LE(offset+30)+bytes.readUInt16LE(offset+32);
    }
    assert.deepEqual(names,["all-posts.zip","schemas-and-ai-instructions.zip","reports/content-audit.json","reports/adsense-readiness.json","manifest.json"]);
  }finally{if(original===undefined)delete globalThis.self;else globalThis.self=original;}
});
