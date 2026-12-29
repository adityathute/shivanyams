import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const demo=read("./terminal-demo.ts"),ui=read("./LiveTerminal.tsx");
test("demo stress rates and bounded rendering",()=>{
 assert.match(demo,/fullHeavy:100,peak:10000/);
 assert.match(ui,/demoBudget\(elapsed,pace,demoRemainder\)/);
 assert.match(ui,/simulator.current.advance\(budget.events\)/);
 assert.match(ui,/displayedTotal=simulator.current.total\(\)/);
 assert.match(ui,/setRows\(old=>\[row,\.\.\.old\].slice\(0,100\)\)/);
 assert.match(ui,/pace>=100\?40:50/);
});
test("demo is development-only and actual route stays real",()=>{
 assert.match(read("./page.tsx"),/NODE_ENV!=="development"\)notFound\(\)/);
 assert.match(read("./page.tsx"),/<LiveTerminal demo\/>/);
 assert.match(read("../terminal/page.tsx"),/<LiveTerminal\/>/);
 assert.match(read("./demo/page.tsx"),/redirect\("\/admin\/live"\)/);
});

test("demo retains bounded category history",()=>{
 assert.match(demo,/recentByKind/);
 assert.match(demo,/history\.length>100/);
 assert.match(ui,/simulator.current.advance\(1600\)/);
 assert.match(ui,/simulator.current.recent\(next\)/);
 assert.match(ui,/simulator.current.latestMatching\(activeFilter\)/);
});
