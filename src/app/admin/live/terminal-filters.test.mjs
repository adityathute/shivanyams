import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const source=read("./terminal-filters.ts");
// Extract the small pure predicate to run behavior checks without a TS loader.
const predicate=source.match(/export function matchesTraffic\(traffic:string,filter:TrafficFilter\):boolean \{([\s\S]*?)\n\}/);
assert.ok(predicate);
const matches=new Function("traffic","filter",predicate[1]);
const kinds=["registered","public","admin","staff","search_bot","ai_bot","other_bot","unknown","unrecognized"];
test("traffic filters include registered in public and aggregate only bot types",()=>{
 assert.deepEqual(kinds.filter(k=>matches(k,"all")),kinds);
 assert.deepEqual(kinds.filter(k=>matches(k,"public")),["registered","public"]);
 assert.deepEqual(kinds.filter(k=>matches(k,"bots")),["search_bot","ai_bot","other_bot"]);
 assert.deepEqual(kinds.filter(k=>matches(k,"unknown")),["unknown","unrecognized"]);
 for(const kind of kinds.slice(0,7))if(kind!=="public")assert.deepEqual(kinds.filter(k=>matches(k,kind)),[kind]);
});
test("shared terminal filters only recent rows, not polling or totals",()=>{
 const ui=read("./LiveTerminal.tsx"),css=read("./live-terminal.css");
 assert.match(ui,/rows\.filter\(row=>matchesTraffic\(row\.traffic,filter\)\)\.slice\(0,capacity\)/);
 assert.match(ui,/aria-label="More traffic filters"/);
 assert.match(ui,/\},\[account,demo,router\]\)/);
 assert.match(css,/data-kind=registered\]\{--lt-row-color:#00ff41/);
 assert.match(css,/data-kind=public\]\{--lt-row-color:#56c978/);
 assert.match(read("./page.tsx"),/<LiveTerminal demo\/>/);
 assert.match(read("../terminal/page.tsx"),/<LiveTerminal\/>/);
});
