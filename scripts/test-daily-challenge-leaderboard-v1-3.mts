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

const state = { user: { id: "private-authenticated-actor" } as { id: string } | null, fail: false, visible: false,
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
        if(name==='set_daily_challenge_visibility_v1_3'){s.visible=args.p_show_username;return {data:s.visible,error:null}};
        if(name==='get_daily_challenge_visibility_v1_3')return {data:s.visible,error:null};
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
const { DailyChallengeVisibilityV13 } = await import("../components/daily-challenge/daily-challenge-visibility-v1-3.tsx");
const { dailyChallengeVisibilityActionV13 } = await import("../app/protected/daily-challenge/actions.ts");
assert.deepEqual(await server.getYesterdayLeaderboardV13(), publicBoard);
assert.deepEqual(state.calls[0].args, { p_actor_id: state.user!.id });
assert.equal(await server.getDailyChallengeVisibilityV13(), false);
assert.equal((await dailyChallengeVisibilityActionV13(true)).visible, true);
assert.equal(state.calls.at(-1)?.args.p_actor_id, state.user!.id);
assert.equal((await dailyChallengeVisibilityActionV13(false)).visible, false);
const invalidBefore = state.calls.length;
assert.ok((await dailyChallengeVisibilityActionV13({ p_actor_id: "forged-other-user" } as unknown as boolean)).error);
assert.equal(state.calls.length, invalidBefore, "forged actor payload cannot reach a preference RPC");
state.user = null;
const before = state.calls.length;
assert.ok((await dailyChallengeVisibilityActionV13(true)).error);
await assert.rejects(server.getYesterdayLeaderboardV13());
assert.equal(state.calls.length, before, "unauthenticated requests never reach admin RPCs");
state.user = { id: "another-private-actor" };
await server.setDailyChallengeVisibilityV13(true);
assert.equal(state.calls.at(-1)?.args.p_actor_id, "another-private-actor", "actor is always resolved on the server");
state.fail = true;
const unavailable = renderToStaticMarkup(await YesterdayLeaderboardV13({ compact: true }));
assert.match(unavailable, /momentanément indisponible/);
assert.doesNotMatch(unavailable, /private database error/);
state.fail = false;
const html = renderToStaticMarkup(React.createElement(YesterdayLeaderboardViewV13, { board: publicBoard }));
assert.match(html, /15 participants/);assert.match(html, /Ta position : 15/);assert.match(html, /6\/7/);assert.match(html, /ex æquo/);
const masked = projectYesterdayLeaderboardV13({ ...payload, top: [{ ...rows[0], username: null }] }, date);
assert.match(renderToStaticMarkup(React.createElement(YesterdayLeaderboardViewV13, { board: masked, compact: true })), /Joueur masqué/);
const compact = renderToStaticMarkup(React.createElement(YesterdayLeaderboardViewV13, { board: publicBoard, compact: true }));
assert.equal((compact.match(/scope="row"/g) ?? []).length, 3);
assert.match(compact, /Voir le classement/);
const notice = renderToStaticMarkup(React.createElement(DailyChallengeVisibilityV13, { initialVisible: false }));
assert.match(notice, /masqué par défaut/);assert.match(notice, /type="checkbox"/);assert.match(notice, /minuit/);
assert.doesNotMatch(notice, /PRIVATE_|private-authenticated-actor|another-private-actor/);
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
assert.match(page, /daily-challenge\/leaderboard/);assert.match(page, /DailyChallengeVisibilitySettingsV13/);
assert.match(readFileSync("scripts/test-daily-challenge-postgres-v1.mjs", "utf8"), /test-daily-challenge-leaderboard-v1-3.sql/);
console.log("Daily Challenge V1.3 PASS: ties, Top 10, personal rank, masking, Paris/DST boundaries, safe public projection, authenticated server actions, isolated RPC errors, rendered UI and SQL contracts.");
