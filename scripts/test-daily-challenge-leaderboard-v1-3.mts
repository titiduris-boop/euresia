// Legacy score-only behavior remains intentionally covered while the V1.4 time tie-break is opt-in.
process.env.V14_TIMED_DAILY_LEADERBOARD="0";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getEuresiaChallengeDateV1 } from "../lib/daily-challenge/daily-challenge-date-v1.ts";
import { previousChallengeDateV13, projectYesterdayLeaderboardV13 } from "../lib/daily-challenge/daily-challenge-leaderboard-model-v1-3.ts";

const date = previousChallengeDateV13(getEuresiaChallengeDateV1());
const scores = [7, 6, 6, 3, ...Array(10).fill(2), 0];
const rows = scores.map((correctAnswers, i) => ({ rank: scores.filter(score => score > correctAnswers).length + 1, username: `Player${i}`, correctAnswers, isSelf: i === 14 }));
const payload = { challengeDate: date, participants: 15, top: rows.slice(0, 10), personal: { ...rows[14], inTopTen: false } };
const publicBoard = projectYesterdayLeaderboardV13(payload, date);
assert.deepEqual(publicBoard.top.slice(0, 4).map(row => row.rank), [1, 2, 2, 4]);
assert.equal(publicBoard.personal?.rank, 15);
assert.equal(publicBoard.personal?.inTopTen, false);
assert.equal(publicBoard.personal?.correctAnswers, 0);
assert.deepEqual(projectYesterdayLeaderboardV13({ challengeDate: date, participants: 0, top: [], personal: null }, date).top, []);
assert.equal(projectYesterdayLeaderboardV13({ ...payload, personal: null }, date).personal, null);
const poisoned = { ...payload, email: "PRIVATE_EMAIL", user_id: "PRIVATE_UUID", answers: "PRIVATE_ANSWER", solution: "PRIVATE_SOLUTION",
  top: payload.top.map(row => ({ ...row, email: "PRIVATE_EMAIL", user_id: "PRIVATE_UUID", solution: "PRIVATE_SOLUTION" })),
  personal: { ...payload.personal, email: "PRIVATE_EMAIL", user_id: "PRIVATE_UUID" } };
assert.doesNotMatch(JSON.stringify(projectYesterdayLeaderboardV13(poisoned, date)), /PRIVATE_/);
for (const bad of [{ ...payload, challengeDate: getEuresiaChallengeDateV1() }, { ...payload, top: Array(11).fill(rows[0]) },
  { ...payload, top: [{ ...rows[0], correctAnswers: 8 }] }, { ...payload, top: [{ ...rows[0], username: "email@example.com" }] }]) {
  assert.throws(() => projectYesterdayLeaderboardV13(bad, date));
}
for (const [instant, yesterday] of [
  ["2026-03-29T21:59:59Z", "2026-03-28"], ["2026-03-29T22:00:00Z", "2026-03-29"],
  ["2026-10-25T22:59:59Z", "2026-10-24"], ["2026-10-25T23:00:00Z", "2026-10-25"],
  ["2026-12-31T23:00:00Z", "2026-12-31"], ["2026-03-29T01:00:00Z", "2026-03-28"],
] as const) assert.equal(previousChallengeDateV13(getEuresiaChallengeDateV1(new Date(instant))), yesterday);

// Eligibility reference checks both DST cutoffs, including exact midnight.
for (const cutoff of ["2026-03-29T22:00:00Z", "2026-10-25T23:00:00Z"]) {
  const end = Date.parse(cutoff);
  const cases = [{ completed: true, completedAt: end - 1 }, { completed: true, completedAt: end },
    { completed: true, completedAt: end + 1 }, { completed: false, completedAt: end - 1 }];
  assert.equal(cases.filter(run => run.completed && run.completedAt < end).length, 1);
}

const state = { user: { id: "private-authenticated-actor" } as { id: string } | null, fail: false,
  board: poisoned as unknown, calls: [] as { name: string; args: Record<string, unknown> }[] };
(globalThis as Record<string, unknown>).__leaderboardTest = state;
(globalThis as Record<string, unknown>).__leaderboardReact = React;
const root = new URL("../", import.meta.url);
registerHooks({
  resolve(specifier, context, nextResolve) {
    const mocks: Record<string, string> = {
      "server-only": "export {};",
      "next/link": 'export default function Link(props){return globalThis.__leaderboardReact.createElement("a",props)}',
      "next/navigation": "export const useRouter=()=>({refresh(){}});",
      "next/cache": "export const revalidatePath=()=>{};",
      "@/lib/auth/request-user-v1": "export const getRequestUserV1=async()=>({data:{user:globalThis.__leaderboardTest.user},error:null});",
      "@/lib/supabase/admin": `export const createAdminClient=()=>({rpc:async(name,args)=>{
        const s=globalThis.__leaderboardTest;s.calls.push({name,args});
        if(s.fail)return {data:null,error:{message:'private database error'}};
        return {data:s.board,error:null};
      }});`,
    };
    if (mocks[specifier]) return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
    const url = specifier.startsWith("@/") ? new URL(specifier.slice(2), root) : specifier.startsWith(".") ? new URL(specifier, context.parentURL) : null;
    if (url && !existsSync(fileURLToPath(url))) for (const extension of [".ts", ".tsx"]) {
      if (existsSync(fileURLToPath(url) + extension)) return { url: pathToFileURL(fileURLToPath(url) + extension).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith(".tsx")) return { format: "module", source: ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
    }).outputText, shortCircuit: true };
    return nextLoad(url, context);
  },
});
const server = await import("../lib/daily-challenge/daily-challenge-leaderboard-v1-3.ts");
const { YesterdayLeaderboardViewV13, YesterdayLeaderboardV13 } = await import("../components/daily-challenge/daily-challenge-leaderboard-v1-3.tsx");
assert.deepEqual(await server.getYesterdayLeaderboardV13(), publicBoard);
assert.deepEqual(state.calls[0].args, { p_actor_id: state.user!.id });
assert.deepEqual(Object.keys(server).sort(), ["getYesterdayLeaderboardV13","getYesterdayLeaderboardV15"], "No old visibility helpers; historical reader and opt-in timed reader coexist");
state.user = null;
const before = state.calls.length;
await assert.rejects(server.getYesterdayLeaderboardV13());
assert.equal(state.calls.length, before, "unauthenticated requests never reach admin RPCs");
state.user = { id: "another-private-actor" };
await server.getYesterdayLeaderboardV13();
assert.equal(state.calls.at(-1)?.args.p_actor_id, "another-private-actor", "actor is always resolved on the server");
assert.ok(state.calls.every(call => call.name === "get_daily_challenge_yesterday_leaderboard_v1_3"), "only read RPC is used");
state.fail = true;
const unavailable = renderToStaticMarkup(await YesterdayLeaderboardV13({ compact: true }));
assert.match(unavailable, /momentanément indisponible/);
assert.doesNotMatch(unavailable, /private database error/);
state.fail = false;
const html = renderToStaticMarkup(React.createElement(YesterdayLeaderboardViewV13, { board: publicBoard }));
assert.match(html, /15 participants/);assert.match(html, /Ta position : 15/);assert.match(html, /6\/7/);assert.match(html, /ex æquo/);
assert.equal((html.match(/scope="row"/g) ?? []).length, 10, "dedicated view preserves detailed Top 10");
assert.equal((html.match(/daily-leaderboard-finalist/g) ?? []).length, 3, "dedicated view includes podium");
assert.doesNotMatch(html, /masqu|checkbox|PRIVATE_|private-authenticated-actor/);
const legacy = projectYesterdayLeaderboardV13({ ...payload, top: [{ ...rows[0], username: null }] }, date);
const legacyHome = renderToStaticMarkup(React.createElement(YesterdayLeaderboardViewV13, { board: legacy, compact: true, embedded: true }));
assert.match(legacyHome, /Explorateur/);assert.doesNotMatch(legacyHome, /Joueur sans pseudonyme|daily-leaderboard-card|PRIVATE_|email|[a-f0-9]{8}-[a-f0-9]{4}-/);
assert.match(renderToStaticMarkup(React.createElement(YesterdayLeaderboardViewV13, { board: legacy })), /Joueur sans pseudonyme/);
const compact = renderToStaticMarkup(React.createElement(YesterdayLeaderboardViewV13, { board: publicBoard, compact: true }));
assert.equal((compact.match(/daily-leaderboard-finalist/g) ?? []).length, 3);
assert.doesNotMatch(compact, /<table/);
assert.match(compact, /Voir le classement complet/);
assert.match(compact, /href="\/jeu\/defi-du-jour\/classement"/);
assert.match(compact, /Player0/);assert.match(compact, /Player1/);assert.match(compact, /Player2/);
assert.match(compact, /Ex æquo/);
const { DailyChallengeCardV1 } = await import("../components/daily-challenge/daily-challenge-card-v1.tsx");
const challengeHtml = renderToStaticMarkup(React.createElement(DailyChallengeCardV1, { status: "completed", score: 850, medal: "Or", embedded: true }));
assert.match(challengeHtml, /<section/);assert.doesNotMatch(challengeHtml, /euresia-card/);
for (const text of ["DÉFI DU JOUR", "7 questions, 7 domaines", "Terminé", "Voir le résultat", "850", "Médaille Or"]) assert.ok(challengeHtml.includes(text));
for (const [status, cta] of [["available", "Jouer"], ["active", "Reprendre"], ["unavailable", "Réessayer"]]) {
 const rendered = renderToStaticMarkup(React.createElement(DailyChallengeCardV1, { status, embedded: true }));
 assert.ok(rendered.includes(cta));assert.match(rendered, /href="\/jeu\/defi-du-jour"/);
}
state.fail = true;
const embeddedError = renderToStaticMarkup(await YesterdayLeaderboardV13({ compact: true, embedded: true }));
assert.match(embeddedError, /momentanément indisponible/);assert.match(embeddedError, /Voir le classement complet/);
assert.doesNotMatch(embeddedError, /daily-leaderboard-card|private database error/);
state.fail = false;
for (const [scores, expectedRanks] of [
 [[], []], [[7], [1]], [[7, 6], [1, 2]], [[7, 7, 6], [1, 1, 3]], [[7, 6, 6], [1, 2, 2]],
] as [number[], number[]][]) {
 const players = scores.map((correctAnswers, i) => ({ rank: expectedRanks[i], username: `LongPublicPlayer000${i}`, correctAnswers, isSelf: i === 0 }));
 const board = projectYesterdayLeaderboardV13({ challengeDate: date, participants: players.length, top: players,
  personal: players.length ? { ...players[0], inTopTen: true } : null }, date);
 assert.deepEqual(board.top.map(player => player.rank), expectedRanks);
 for (const compact of [true, false]) {
  const rendered = renderToStaticMarkup(React.createElement(YesterdayLeaderboardViewV13, { board, compact, embedded: compact }));
  assert.equal((rendered.match(/daily-leaderboard-finalist/g) ?? []).length, players.length);
  assert.match(rendered, new RegExp(`${players.length} participant`));
  assert.doesNotMatch(rendered, /PRIVATE_|email|[a-f0-9]{8}-[a-f0-9]{4}-|masqu|checkbox/);
  if (!players.length) {
   assert.match(rendered, /Le podium attend ses premiers joueurs/);
   assert.doesNotMatch(rendered, /daily-leaderboard-podium|<table/);
  } else {
   assert.match(rendered, new RegExp(`data-count="${players.length}"`));
   if (compact) assert.match(rendered, /data-premium="true"/);
   else assert.doesNotMatch(rendered, /data-premium="true"|home-podium-decoration/);
   for (const [i, player] of players.entries()) {
    const tie = players.filter(other => other.rank === player.rank).length > 1;
    assert.ok(rendered.includes(`aria-label="Rang ${player.rank}${tie ? ", ex æquo" : ""}"`));
    assert.match(rendered, new RegExp(`data-rank="${player.rank}" data-seat="${i + 1}"`));
    assert.ok(rendered.includes(player.username));
   }
  }
 }
}
// A tie across the tenth seat retains ten rows and the outsider's shared rank.
const eleven = Array.from({ length: 11 }, (_, i) => ({ rank: 1, username: `Player${i}`, correctAnswers: 7, isSelf: i === 10 }));
const boundary = projectYesterdayLeaderboardV13({ challengeDate: date, participants: 11, top: eleven.slice(0, 10), personal: { ...eleven[10], inTopTen: false } }, date);
const boundaryHtml = renderToStaticMarkup(React.createElement(YesterdayLeaderboardViewV13, { board: boundary }));
assert.equal((boundaryHtml.match(/scope="row"/g) ?? []).length, 10);
assert.match(boundaryHtml, /Ta position : 1/);assert.match(boundaryHtml, /Player10/);assert.match(boundaryHtml, /ex æquo/);
const empty = renderToStaticMarkup(React.createElement(YesterdayLeaderboardViewV13, { board: { challengeDate: date, participants: 0, top: [], personal: null } }));
assert.match(empty, /Personne n’a terminé/);

const sql = readFileSync("supabase/migrations/20261009140000_daily_challenge_yesterday_leaderboard_v1_3.sql", "utf8");
assert.match(sql, /rank\(\) over\(order by correct_answers desc\)/);
assert.match(sql, /current_timestamp at time zone 'Europe\/Paris'/);
assert.match(sql, /completed_at<\(\(v_date\+1\)::timestamp at time zone 'Europe\/Paris'\)/);
assert.match(sql, /having count\(\*\)=7/);assert.match(sql, /default false/);assert.match(sql, /enable row level security/);
assert.doesNotMatch(sql, /create or replace function|solution_snapshot|user_answer|xp_events|medal|p_date/);
const home = readFileSync("components/home/home-overview.tsx", "utf8");
assert.ok(home.indexOf("{yesterdayPodium}") > home.indexOf("<DailyChallengeCardV1"));
const page = readFileSync("app/protected/daily-challenge/page.tsx", "utf8");
assert.match(page, /defi-du-jour\/classement/);assert.doesNotMatch(page, /Visibility|masqu|checkbox/);assert.match(page, /pseudonyme public Eurésia/);
assert.match(readFileSync("scripts/test-daily-challenge-postgres-v1.mjs", "utf8"), /test-daily-challenge-leaderboard-v1-3.sql/);
const publicSql = readFileSync("supabase/migrations/20261009150000_daily_challenge_public_leaderboard_v1_4.sql", "utf8");
assert.match(publicSql, /create or replace function public.get_daily_challenge_yesterday_leaderboard_v1_3/);
assert.match(publicSql, /p.username,/);
assert.match(publicSql, /row_number\(\) over\(order by correct_answers desc,id\) seat/);
assert.doesNotMatch(publicSql, /over\(order by[^)]*username/);
assert.doesNotMatch(publicSql, /pref\.|show_username|daily_challenge_leaderboard_preferences|display_name|solution|user_answer|\b(update|delete|insert|alter table)\b/i);
for (const contract of [/rank\(\) over\(order by correct_answers desc\)/, /current_timestamp at time zone 'Europe\/Paris'/, /completed_at<\(\(v_date\+1\)::timestamp at time zone 'Europe\/Paris'\)/, /having count\(\*\)=7/, /security definer set search_path=''/, /from public,anon,authenticated,service_role/, /to service_role/]) assert.match(publicSql, contract);
assert.doesNotMatch(readFileSync("app/protected/daily-challenge/actions.ts", "utf8"), /Visibility|visibility/);
assert.doesNotMatch(readFileSync("app/protected/daily-challenge/leaderboard/page.tsx", "utf8"), /Visibility|préférence|masqu/);
assert.equal(existsSync("components/daily-challenge/daily-challenge-visibility-v1-3.tsx"), false);
assert.equal(existsSync("components/daily-challenge/daily-challenge-visibility-settings-v1-3.tsx"), false);
const css = readFileSync("app/globals.css", "utf8");
assert.match(css, /\.daily-leaderboard-podium\[data-count="1"\].*max-width: 240px; grid-template-columns: minmax\(0, 1fr\)/);
assert.match(css, /\.daily-leaderboard-podium\[data-count="2"\].*repeat\(2, minmax\(0, 1fr\)\)/);
for (const [seat, column] of [[1, 2], [2, 1], [3, 3]]) {
 assert.match(css, new RegExp(`data-count="3"\\] > \\[data-seat="${seat}"\\] \\{ grid-column: ${column}; grid-row: 1;`));
}
const harness = readFileSync("scripts/test-daily-challenge-postgres-v1.mjs", "utf8");
assert.ok(harness.indexOf("20261009150000_daily_challenge_public_leaderboard_v1_4.sql") < harness.indexOf("test-daily-challenge-leaderboard-v1-4.sql"));
console.log("Daily Challenge V1.3/V1.4 PASS: public pseudonyms, premium podium, Top 10/personal, ties, Paris/DST, safe projection, authenticated read, error isolation, removed preferences and incremental SQL contract.");
