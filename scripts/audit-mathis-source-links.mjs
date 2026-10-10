import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const root = path.resolve("content/nodes");
const files = [];
function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (p.endsWith(".json")) files.push(p);
  }
}
walk(root);
let historical = new Set();
try {
  historical = new Set(execFileSync("git",["ls-tree","-r","--name-only","origin/main","content/nodes"],{encoding:"utf8"})
    .trim().split("\n").map(x=>path.resolve(x)));
} catch {
  throw new Error("Missing origin/main baseline: source audit cannot safely identify the 195 new fiches");
}
const nodes = files.filter(file => !historical.has(file))
  .map(file => JSON.parse(fs.readFileSync(file,"utf8")));
const output = [];
let index = 0;
const workers = 12;
function label(status) {
  if (status >= 200 && status < 400) return "reachable";
  if (status === 404 || status === 410) return "broken";
  return "inconclusive";
}
async function checkUrl(url) {
  try {
    const res = await fetch(url, { method:"GET", redirect:"follow", signal:AbortSignal.timeout(12000), headers:{"User-Agent":"Euresia-Editorial-Sources-Check/1.0","Accept":"text/html,application/pdf;q=0.9,*/*;q=0.5"} });
    try {await res.body?.cancel();} catch {}
    return { url, status:res.status, outcome:label(res.status), finalUrl:res.url };
  } catch(err) {
    return { url, status:null, outcome:"inconclusive", error:String(err?.message ?? err).slice(0,100) };
  }
}
async function runner() {
  while(index < nodes.length) {
    const node = nodes[index++];
    const candidates = node.sources.filter(s => /^https?:\/\//.test(s.url));
    const checked = [];
    if (candidates.length > 0) checked.push(await checkUrl(candidates[0].url));
    if (checked[0]?.outcome !== "reachable" && candidates.length > 1)
      checked.push(await checkUrl(candidates[1].url));
    output.push({slug:node.slug, checked, hasReachable:checked.some(s=>s.outcome==="reachable")});
  }
}
await Promise.all(Array.from({length:workers},runner));
output.sort((a,b) => a.slug.localeCompare(b.slug));
const totals = {
  checkedNodes:output.length,
  reachable:output.filter(x=>x.hasReachable).length,
  blockedOrUncertain:output.filter(x=>!x.hasReachable && !x.checked.some(s=>s.outcome==="broken")).length,
  atLeastOneBroken:output.filter(x=>x.checked.some(s=>s.outcome==="broken")).length
};
console.log("MATHIS SOURCE ACCESSIBILITY — HTTP CHECK ONLY (not a factual/editorial approval)");
console.log(JSON.stringify(totals,null,2));
const problems = output.filter(x=>!x.hasReachable || x.checked.some(y=>y.outcome==="broken"));
for(const item of problems) console.log(JSON.stringify(item));
if(process.env.GITHUB_STEP_SUMMARY) {
  const tableRows = Object.entries(totals).map(p=>"| "+p[0]+" | "+p[1]+" |").join("\n");
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
    "\n### Mathis source URL checks\n\n| Check | Count |\n| --- | ---: |\n"+tableRows+
    "\n\nHTTP accessibility is not evidence that a page supports every statement or answer.\n");
}
