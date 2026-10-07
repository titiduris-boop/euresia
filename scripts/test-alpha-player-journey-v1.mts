import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { safeInternalDestination, destinationForEntryV1 } from "../lib/auth/routing-v1.ts";
import { validMissionJourneyStepsV1, missionResumeIndexV1 } from "../lib/learning/mission-journey-v1.ts";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const parse = (path: string) => ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function nodes(file: ts.Node): ts.Node[] {
  const found: ts.Node[] = []; const visit = (node: ts.Node) => { found.push(node); ts.forEachChild(node, visit); }; visit(file); return found;
}
for (const path of ["app/page.tsx", "app/start/page.tsx"]) {
  assert.ok(nodes(parse(path)).some(node => ts.isCallExpression(node) && node.expression.getText() === "redirect" && node.arguments[0]?.getText() === '"/auth/continue"'), path);
}
const complete = { authenticated: true, username: "Player", onboarding: true, diagnostic: true };
for (const next of ["/protected", "/protected/brain", "/protected/knowledge", "/protected/progression", "/protected/league", "/protected/brain/science"]) {
  assert.equal(safeInternalDestination(next), next);
  for (const [state, expected] of [
    [{ ...complete, authenticated: false }, "/auth/login"],
    [{ ...complete, username: null }, "/auth/username"],
    [{ ...complete, onboarding: false }, "/onboarding"],
    [{ ...complete, diagnostic: false }, "/diagnostic"],
  ] as const) {
    const destination = new URL(destinationForEntryV1(state, next), "https://local.invalid");
    assert.equal(destination.pathname, expected);
    assert.equal(destination.searchParams.get("next") ?? "/protected", next);
  }
  assert.equal(destinationForEntryV1(complete, next), next);
}
for (const next of [null, "", "//evil.com", "https://evil.com", "javascript:alert(1)", "/protected/../auth/login", "/protected%2fleague", "/protected\\league", "/protected?next=https://evil.com", "/protected#x", "/auth/continue", "/express/continue?sessionId=x", "/protected\n/league", "/protected//league"]) {
  assert.equal(safeInternalDestination(next), "/protected");
}
console.log("PASS central entry, prerequisite order, safe destinations and open redirect rejection");

const steps = ["discovery", "comprehension", "reactivation", "challenge"].map((role, index) => ({
  id: `step-${index}`, role, position: index + 1,
  interaction: index === 0 ? null : { interactionType: ["qcm", "true_false", "short_answer"][index - 1], publicPayload: { options: [{id: "a", label: "A"}, {id: "b", label: "B"}] } },
}));
assert.equal(validMissionJourneyStepsV1(steps), true);
for (const invalid of [[], steps.slice(1), steps.map(s => ({...s, position: 1})), steps.map(s => ({...s, role: "bad"})), steps.map(s => ({...s, interaction: null})), steps.map(s => ({...s, interaction: s.interaction ? {...s.interaction, interactionType: "bad"} : null})), steps.map(s => ({...s, interaction: s.interaction ? {...s.interaction, publicPayload: {options: []}} : null}))]) {
  assert.equal(validMissionJourneyStepsV1(invalid), false);
}
assert.equal(missionResumeIndexV1(steps, []), 0);
assert.equal(missionResumeIndexV1(steps, ["foreign"]), 0);
assert.equal(missionResumeIndexV1(steps, ["step-1"]), 2);
assert.equal(missionResumeIndexV1(steps, ["step-1", "step-2"]), 3);
assert.equal(missionResumeIndexV1(steps, ["step-1", "step-2", "step-3"]), 4);
assert.equal(missionResumeIndexV1(steps, ["step-3"]), 1);
console.log("PASS Mission validity, three interaction types and persisted resume positions");

// Real components with deterministic hooks: exercise same-tick double click and recovery.
const hookState: unknown[] = []; let cursor = 0;
const hooks = {
  useState(initial: unknown) { const index = cursor++; if (!(index in hookState)) hookState[index] = typeof initial === "function" ? initial() : initial;
    return [hookState[index], (value: unknown) => { hookState[index] = typeof value === "function" ? value(hookState[index]) : value; }]; },
  useRef(initial: unknown) { const index = cursor++; if (!(index in hookState)) hookState[index] = { current: initial }; return hookState[index]; },
};
const memory = { user: {id: "player"} as {id: string} | null, active: false, fail: false, filters: [] as unknown[][], rows: null as Record<string, Record<string, unknown>[]> | null, pathname: "/protected/brain/science" };
Object.assign(globalThis, { __journeyHooks: hooks, __journeyReact: React, __journeyMemory: memory });
registerHooks({
  resolve(specifier, context, next) {
    const mocks: Record<string,string> = {
      "server-only": "export {};",
      "next/navigation": "export const usePathname=()=>globalThis.__journeyMemory.pathname;export const redirect=path=>{throw new Error('redirect:'+path)};export const notFound=()=>{throw new Error('notFound')};",
      "@/lib/progression/require-player-entry-v1": "export async function requirePlayerEntryV1(){return;}",
      "@/lib/supabase/server": `export const createClient=async()=>({auth:{getUser:async()=>({data:{user:globalThis.__journeyMemory.user}})},from:table=>{
        const s=globalThis.__journeyMemory;const filters=[];let single=false;let from=0,to=Infinity;const q={
          select:()=>q,eq:(...args)=>{s.filters.push(args);filters.push(row=>row[args[0]]===args[1]);return q;},
          is:(key,value)=>{filters.push(row=>(row[key]??null)===value);return q;},
          in:(...args)=>{s.filters.push(args);filters.push(row=>args[1].includes(row[args[0]]));return q;},
          order:()=>q,limit:()=>q,range:(a,b)=>{from=a;to=b+1;return q;},single:()=>{single=true;return q;},maybeSingle:()=>{single=true;return q;},
          then:resolve=>{const rows=s.rows?(s.rows[table]??[]).filter(row=>filters.every(f=>f(row))).slice(from,to):s.active?[{id:'active'}]:[];
            return Promise.resolve({data:single?rows[0]??null:rows,error:s.fail?new Error('offline'):null}).then(resolve);}
        };return q; }});`,
    };
    if (specifier === "react" && context.parentURL?.endsWith("express-session-launcher.tsx")) return {url: "data:text/javascript,"+encodeURIComponent("export const useState=globalThis.__journeyHooks.useState;export const useRef=globalThis.__journeyHooks.useRef;"), shortCircuit:true};
    if (mocks[specifier]) return {url: "data:text/javascript,"+encodeURIComponent(mocks[specifier]), shortCircuit:true};
    if (specifier === "next/image") return { url: "data:text/javascript," + encodeURIComponent(`import mod from ${JSON.stringify(new URL('../node_modules/next/image.js', import.meta.url).href)}; export default mod.default;`), shortCircuit: true };
    if (specifier === "next/link") return next("next/link.js", context);
    const url = specifier.startsWith("@/") ? new URL(specifier.slice(2),root) : specifier.startsWith(".") ? new URL(specifier,context.parentURL) : null;
    if (url && !existsSync(fileURLToPath(url))) for (const ext of [".ts", ".tsx"]) if (existsSync(fileURLToPath(url)+ext)) return {url:pathToFileURL(fileURLToPath(url)+ext).href,shortCircuit:true};
    return next(specifier,context);
  },
  load(url, context, next) {
    if (url.endsWith(".tsx")) return {format:"module", source:ts.transpileModule(readFileSync(fileURLToPath(url),"utf8"),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.ESNext}}).outputText,shortCircuit:true};
    return next(url,context);
  },
});
const { default: SignupConfirmation } = await import("../app/auth/sign-up-success/page.tsx");
for (const [next, expected] of [["/protected/league", "/protected/league"], ["https://evil.com", "/protected"]]) {
  const boundary = SignupConfirmation({searchParams: Promise.resolve({next})}) as React.ReactElement<{children:React.ReactElement}>;
  const child = boundary.props.children;
  const content = await (child.type as (props: unknown)=>Promise<React.ReactElement>)(child.props);
  assert.ok(renderToStaticMarkup(content).includes(`href="/auth/login?next=${encodeURIComponent(expected)}"`));
}
console.log("PASS Signup confirmation retains only a safe return destination");
const { ExpressSessionLauncher } = await import("../components/express-session-launcher.tsx");
function button(element: React.ReactNode): React.ReactElement<{onClick:()=>void; disabled:boolean}> | undefined {
  if (!React.isValidElement(element)) return undefined;
  const props = element.props as {onClick?:()=>void; children?:React.ReactNode};
  if (props.onClick) return element as React.ReactElement<{onClick:()=>void; disabled:boolean}>;
  for (const child of React.Children.toArray(props.children)) { const found = button(child); if (found) return found; }
}
const launch = () => { cursor=0; return ExpressSessionLauncher({variant:"home",hasActiveSession:true}); };
let requests=0; let resolveRequest: (value: Response)=>void = () => {};
const replacements: string[]=[];
const oldFetch=globalThis.fetch;
Object.assign(globalThis,{window:{location:{href:"http://localhost:3000/protected",replace:(url:string)=>replacements.push(url)}}});
globalThis.fetch=async()=>{requests++;return await new Promise<Response>(resolve=>{resolveRequest=resolve;});};
const action=button(launch())!;
assert.match(renderToStaticMarkup(launch()), /Reprendre/);
action.props.onClick();action.props.onClick();assert.equal(requests,1);
assert.equal(button(launch())!.props.disabled,true);
resolveRequest(Response.json({sessionId:"owned",status:"in_progress",engineVersion:"v1",resumed:true}));
await new Promise(resolve=>setImmediate(resolve));
assert.equal(requests, 2, "The authoritative next endpoint runs once after the session response");
resolveRequest(Response.json({completed:false,mission:{id:"selected-mission"}}));
await new Promise(resolve=>setImmediate(resolve));
assert.deepEqual(replacements,["/missions/selected-mission?sessionId=owned"]);
hookState.length=0;requests=0;
globalThis.fetch=async()=>{requests++;throw new Error("network");};
const originalError=console.error;console.error=()=>{};
try { button(launch())!.props.onClick();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(button(launch())!.props.disabled,false);
  assert.match(renderToStaticMarkup(launch()),/Impossible de préparer/);
  button(launch())!.props.onClick();await new Promise(resolve=>setImmediate(resolve));assert.equal(requests,2);
} finally { globalThis.fetch=oldFetch;console.error=originalError; }
const {hasActiveExpressSessionV1}=await import("../lib/learning/express-entry-v1.ts");
assert.equal(await hasActiveExpressSessionV1(),false);memory.active=true;assert.equal(await hasActiveExpressSessionV1(),true);
assert.ok(memory.filters.some(args=>args[0]==="user_id" && args[1]==="player"));
assert.ok(memory.filters.some(args=>args[0]==="engine_version" && args[1]==="v1"));
memory.user=null;assert.equal(await hasActiveExpressSessionV1(),false);
const { ProductNavigationV1, PRODUCT_DESTINATIONS_V1, PRODUCT_NAVIGATION_ICONS_V1 } = await import("../components/product-navigation-v1.tsx");
assert.deepEqual(PRODUCT_DESTINATIONS_V1, [
  { href: "/protected", label: "Accueil" }, { href: "/protected/brain", label: "Mon cerveau" },
  { href: "/protected/knowledge", label: "Mes connaissances" }, { href: "/protected/progression", label: "Progression" },
  { href: "/protected/league", label: "Ligue" }, { href: "/protected/social", label: "Social" },
]);
assert.deepEqual(PRODUCT_NAVIGATION_ICONS_V1, ["home", "brain", "explore", "progress", "trophy", "friends"]);
const nav=renderToStaticMarkup(React.createElement(ProductNavigationV1));
assert.match(nav,/<a(?=[^>]*href="\/protected\/brain")(?=[^>]*aria-current="page")[^>]*>/);
assert.equal((nav.match(/aria-current="page"/g)??[]).length,1);
assert.match(nav,/font-bold text-brand-link/);
assert.match(nav,/fixed inset-x-0 bottom-0/);
assert.match(nav,/lg:inset-y-0/);
assert.match(nav,/lg:w-\[232px\]/);
assert.match(nav,/lg:flex-col/);
assert.match(nav,/euresia-logo.webp/);
assert.equal((nav.match(/<img/g)??[]).length,7);
for (const asset of ["home", "brain", "explore", "progress", "trophy", "friends"]) assert.ok(nav.includes(`${asset}.webp`));
console.log("PASS real launcher double click, loading/error/retry, read-only ownership and nested active navigation");

// Exercise the real async Mission page, including ownership, slot order and resume snapshot.
const { default: MissionPage } = await import("../app/missions/[missionId]/page.tsx");
memory.user = { id: "player" };
memory.rows = {
  learning_sessions: [{id:"session-a",user_id:"player",session_type:"express",engine_version:"v1",status:"in_progress"}],
  session_slots: [{mission_id:"done",position:1,intention:"review",status:"completed",learning_session_id:"session-a"}, {id:"slot-a",mission_id:"mission-a",position:2,intention:"discovery",status:"in_progress",learning_session_id:"session-a"}],
  missions: [{id:"mission-a",title:"Mission",description:null,estimated_duration_seconds:60,validation_status:"validated"}],
  mission_steps: steps.map(step=>({id:step.id,mission_id:"mission-a",position:step.position,role:step.role,interaction_id:step.interaction?`interaction-${step.position}`:null,public_payload:{body:"Discovery"}})),
  interactions: steps.filter(step=>step.interaction).map(step=>({id:`interaction-${step.position}`,interaction_type:step.interaction!.interactionType,prompt:"Question",public_payload:step.interaction!.publicPayload,base_difficulty:1,validation_status:"validated"})),
  mission_runs: [{id:"run-a",user_id:"player",mission_id:"mission-a",status:"in_progress",learning_session_id:"session-a",session_slot_id:"slot-a",started_at:"2026-10-01T00:00:00Z"}],
  attempts: [{id:"answer-a",user_id:"player",mission_run_id:"run-a",mission_step_id:"step-1",interaction_id:"interaction-2",is_correct:true,created_at:"2026-10-01T00:00:00Z"}, {user_id:"other",mission_run_id:"run-a",mission_step_id:"step-2"}],
};
async function loadMission(missionId="mission-a",sessionId="session-a") {
  const props={params:Promise.resolve({missionId}),searchParams:Promise.resolve({sessionId})};
  const page=MissionPage(props) as React.ReactElement<{children:React.ReactNode}>;
  const boundary=React.Children.toArray(page.props.children)[1] as React.ReactElement<{children:React.ReactElement}>;
  const child=boundary.props.children;
  return await (child.type as (props: unknown)=>Promise<React.ReactElement<{resume:{missionRunId:string;answeredStepIds:string[];answers:Array<{missionStepId:string;isCorrect:boolean}>}}>>)(child.props);
}
assert.deepEqual((await loadMission()).props.resume,{missionRunId:"run-a",answeredStepIds:["step-1"],answers:[{missionStepId:"step-1",isCorrect:true}]});
memory.rows.attempts = [1, 2].map((n) => ({ id:`resume-${n}`,user_id:"player",mission_run_id:"run-a",mission_step_id:`step-${n}`,interaction_id:`interaction-${n+1}`,is_correct:true,created_at:`2026-10-01T00:00:0${n}Z` }));
const { calculateMissionGameplayV2 } = await import("../lib/gamification/mission-gameplay-v2.ts");
const restored = (await loadMission()).props.resume;
assert.deepEqual(restored.answers.map(answer=>answer.isCorrect),[true,true]);
assert.equal(calculateMissionGameplayV2(restored.answers.map(answer=>answer.isCorrect)).score,225);
assert.equal(calculateMissionGameplayV2([...restored.answers.map(answer=>answer.isCorrect),false]).finalCombo,0);
assert.equal(calculateMissionGameplayV2([...restored.answers.map(answer=>answer.isCorrect),false]).score,225);
// Historical duplicate compatibility exercises the actual SSR page, not only the ranker.
const savedRuns=structuredClone(memory.rows.mission_runs), savedAnswers=structuredClone(memory.rows.attempts);
memory.rows.mission_runs.push({...memory.rows.mission_runs[0],id:"recent-empty",started_at:"2026-10-02T00:00:00Z"});
memory.rows.attempts=steps.slice(1).map(step=>({id:`answer-${step.id}`,user_id:"player",mission_run_id:"run-a",mission_step_id:step.id,interaction_id:`interaction-${step.position}`,is_correct:false,created_at:"2026-10-01T00:00:00Z"}));
assert.deepEqual((await loadMission()).props.resume,{missionRunId:"run-a",answeredStepIds:["step-1","step-2","step-3"],answers:[{missionStepId:"step-1",isCorrect:false},{missionStepId:"step-2",isCorrect:false},{missionStepId:"step-3",isCorrect:false}]});
memory.rows.attempts=memory.rows.attempts.slice(1);
assert.deepEqual((await loadMission()).props.resume,{missionRunId:"recent-empty",answeredStepIds:[],answers:[]},"Responses after a gap cannot advance SSR position");
memory.rows.mission_runs.push({...savedRuns[0],id:"different-slot",session_slot_id:"other-slot",started_at:"2026-10-03T00:00:00Z"});
assert.equal((await loadMission()).props.resume.missionRunId,"recent-empty","SSR isolates the current Express slot even within the same session/Mission");
memory.rows.mission_runs=savedRuns;memory.rows.attempts=savedAnswers;
await assert.rejects(loadMission("done"),/redirect:\/express\/continue/);
await assert.rejects(loadMission("mission-a","foreign"),/redirect:\/express$/);
memory.rows.learning_sessions[0].status="completed";
await assert.rejects(loadMission(),/redirect:\/express\/continue/);
memory.rows.learning_sessions[0].status="in_progress";
const savedSteps=memory.rows.mission_steps;memory.rows.mission_steps=[];
await assert.rejects(loadMission(),/invalid step/);memory.rows.mission_steps=savedSteps;
memory.user=null;await assert.rejects(loadMission(),/redirect:\/auth\/login/);
console.log("PASS real Mission page auth, ownership, completed session/slot, invalid steps and own persisted answers");


for (const route of ["brain","knowledge","progression","league"]) assert.ok(existsSync(new URL(`app/protected/${route}/page.tsx`,root)));
assert.match(read("components/home/home-overview.tsx"),/<ExpressSessionLauncher/);
for (const path of ["app/express/page.tsx","app/express/continue/page.tsx","app/missions/[missionId]/page.tsx"]) assert.match(read(path),/await requirePlayerEntryV1\(\)/,path);
assert.match(read("app/express/continue/page.tsx"),/if \(!sessionId\)/);
assert.match(read("components/express-session-continue.tsx"),/router\.replace/);
assert.match(read("components/express-session-continue.tsx"),/Retour à l&apos;accueil/);
const mission=read("app/missions/[missionId]/page.tsx");
for (const guard of ['.eq("user_id", user.id)', '.eq("engine_version", "v1")', 'currentSlot.mission_id !== missionId', 'validMissionJourneyStepsV1(steps)', 'canonicalMissionRunV1(resumeRuns, stepRows, answers, user.id, missionId)']) assert.ok(mission.includes(guard),guard);
const runner=read("components/mission-runner.tsx");
assert.match(runner,/window\.location\.replace\(`\/express\/continue\?sessionId=/);
assert.match(runner,/session-mission-transition/);assert.match(runner,/window\.location\.replace\(`\/express\/continue\?sessionId=/);
for (const type of ['"qcm"','"true_false"','"short_answer"']) assert.ok(runner.includes(type));
assert.match(runner,/answerPending\.current/);assert.match(runner,/completionPending\.current/);assert.match(runner,/setStartRetry/);
assert.match(read("components/learning/learning-card-v1.tsx"),/panel === 3 \? <ContinueButton/);
assert.match(read("components/learning/learning-card-v1.tsx"),/headingRef\.current\?\.focus/);
for (const path of ["components/product-navigation-v1.tsx","app/error.tsx","components/express-session-launcher.tsx"]) assert.match(read(path),/min-h-(11|12)/);
// AST audit visible text, including JSX expressions; technical logs and server throws are allowed.
for (const directory of ["app","components"]) for (const relative of readdirSync(new URL(directory+"/",root),{recursive:true})) {
  const path=`${directory}/${relative}`;if(!path.endsWith(".tsx"))continue;
  const file=parse(path);
  for(const node of nodes(file)) {
    if(ts.isJsxAttribute(node)) assert.notEqual(node.name.getText(),"dangerouslySetInnerHTML",path);
    if(ts.isPropertyAccessExpression(node)) assert.notEqual(node.getText(),"window.innerWidth",path);
    if(ts.isJsxText(node) || (ts.isStringLiteral(node) && ts.isJsxExpression(node.parent))) assert.doesNotMatch(node.getText(),/Unable to load|Invalid mission|Internal Server Error|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}/i,path);
  }
}
for(const path of ["components/express-session-launcher.tsx","components/express-session-continue.tsx","components/mission-runner.tsx","components/onboarding-flow.tsx","components/diagnostic-runner.tsx"]) assert.match(read(path),/AbortSignal\.timeout\(20_000\)/);
console.log("PASS routes, ownership/sequencing guards, completion, Learning Card integration, French copy and new touch targets");
console.log("Alpha Player Journey V1: all local checks passed (no remote transport)");
