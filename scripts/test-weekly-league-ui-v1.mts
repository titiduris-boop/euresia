import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync, globSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import "./player-progression-test-runtime.mts";
import type { WeeklyLeagueV1 } from "../lib/gamification/weekly-league-v1.ts";
const { WeeklyLeagueOverview } = await import("../components/league/weekly-league-overview.tsx");
const base: WeeklyLeagueV1 = { startsAt: "2026-09-28T00:00Z", endsAt: "2026-10-05T00:00Z", tierLevel: null, participants: 0, standings: [] };
const pages: Record<string,string> = {};
for (const size of [0,1,9,10,20]) {
  const league: WeeklyLeagueV1 = { ...base, tierLevel: size ? 1 : null, participants: size,
    standings: Array.from({length:size},(_,i) => ({rank:i+1, leaguePoints:95-i*5, displayName:`Joueur ${String(i+1).padStart(2,"0")}`, isCurrentUser:i===0,
      zone:size<10 ? "maintien" : i<3 ? "promotion" : i>=size-3 ? "relegation" : "maintien"})) };
  const html = renderToStaticMarkup(React.createElement(WeeklyLeagueOverview,{league}));
  pages[`/league-${size}`]=html;
  assert.equal((html.match(/<h1\b/g)??[]).length,1);
  assert.doesNotMatch(html,/email|metadata|[0-9a-f]{8}-[0-9a-f]{4}|<table/i);
  if(size===0) { assert.match(html,/Termine une Session Express/); assert.match(html,/Faire ma session/); }
  else {
    assert.equal((html.match(/aria-current="true"/g)??[]).length,1);
    assert.match(html,/Toi/); assert.match(html,/Palier 1/);
    assert.equal((html.match(/league-ranking-row/g)??[]).length,size);
    assert.match(html,/>Joueur 01</);
    assert.equal((html.match(/Podium de la semaine/g)??[]).length, size >= 3 ? 1 : 0);
    if(size>1) assert.match(html,/>Joueur 02</);
    if(size<10) { assert.match(html,/groupe est trop petit/); assert.doesNotMatch(html,/>Promotion<|>Relégation</); }
    else { assert.match(html,/>Promotion</); assert.match(html,/>Maintien</); assert.match(html,/>Relégation</); }
  }
}
const sql = readFileSync("supabase/migrations/20261001150000_weekly_leagues_v1.sql","utf8");
assert.doesNotMatch(sql,/\bprofiles\b|\bdisplay_name\b/i);
assert.doesNotMatch(sql,/correct_answers|knowledge_rating|mastery|confidence|xp_events|user_streaks|premium|difficulty/i);
const client = readFileSync("components/express-session-continue.tsx","utf8");
assert.match(client,/completion\.leaguePointsAwarded/);
assert.doesNotMatch(client,/daily_ordinal|scoring_day|\b25\b|\b10\b|\b5 LP\b/);
const route = readFileSync("app/api/sessions/express-v1/next/route.ts","utf8");
assert.ok(route.indexOf('completeSessionError;')<route.indexOf('const leaguePointsAwarded'));
console.log("Weekly League UI: 0/1/9/10/20, anonymity, current player, zones, independent economy and authoritative summary OK");
if(process.argv.includes("--write-preview")) {
  const styles=globSync(".next/static/**/*.css").map(p=>readFileSync(p,"utf8")).join("\n").replace(/url\(([^)]+)\)/g,(match,raw:string)=>{
    const name=raw.replace(/["']/g,"").split("/").at(-1)!;
    const files=globSync(`.next/static/**/${name}`);
    return name.endsWith(".woff2")&&files.length ? `url(data:font/woff2;base64,${readFileSync(files[0]).toString("base64")})`:match;
  });
  assert.ok(styles.length>0,"Build first for real CSS");
  mkdirSync("/tmp/cpg-step22-preview",{recursive:true});
  const routes:Record<string,string>={};
  for(const [path,html] of Object.entries(pages)) {
    const file=`/tmp/cpg-step22-preview${path}.html`;
    writeFileSync(file,`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${styles}</style></head><body style="font-family:'Plus Jakarta Sans','Plus Jakarta Sans Fallback',sans-serif">${html}</body></html>`);
    routes[path]=file;
  }
  writeFileSync("/tmp/cpg-step22-preview/routes.json",JSON.stringify(routes));
}
