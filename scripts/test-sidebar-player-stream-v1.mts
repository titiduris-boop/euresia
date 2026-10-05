import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { PassThrough } from "node:stream";
import React from "react";
import { renderToPipeableStream } from "react-dom/server";
import "./player-progression-test-runtime.mts";

const state = { gate: Promise.resolve(), failure: "", unranked: false };
Object.assign(globalThis, { __sidebarStreamState: state });
registerHooks({ resolve(specifier, context, next) {
  const mocks: Record<string, string> = {
    "@/lib/auth/player-entry-v1": "export const requireEntryStageV1=async()=>{};",
    "next/navigation": "export const usePathname=()=>'/protected';export const useRouter=()=>({replace(){},refresh(){}});",
    "@/lib/auth/public-identity-v1": "export const getCurrentPublicIdentityV1=async()=>{if(globalThis.__sidebarStreamState.failure==='identity')throw new Error('private@example.invalid');return {username:'PublicPlayer',email:'private@example.invalid'}};",
    "@/lib/progression/player-progression-v1": "export const getPlayerProgressionV1=async()=>{if(globalThis.__sidebarStreamState.failure==='progression')throw new Error('private@example.invalid');return {xp:{playerProgress:{level:23}}}};",
    "@/lib/gamification/weekly-league-v1": "export const getWeeklyLeagueV1=async()=>{await globalThis.__sidebarStreamState.gate;if(globalThis.__sidebarStreamState.failure==='league')throw new Error('private@example.invalid');return {standings:globalThis.__sidebarStreamState.unranked?[{rank:1,isCurrentUser:false,displayName:'OtherPlayer'}]:[{rank:4,isCurrentUser:true}]}};",
  };
  if (mocks[specifier]) return { url: "data:text/javascript," + encodeURIComponent(mocks[specifier]), shortCircuit: true };
  return next(specifier, context);
} });
const { default: ProtectedLayout } = await import("../app/protected/layout.tsx");
const { default: MissionLayout } = await import("../app/missions/layout.tsx");
for (const [name, Layout] of [["protected", ProtectedLayout], ["mission", MissionLayout]] as const)
for (const scenario of ["ranked", "unranked", "league", "progression", "identity"]) {
  let release!: () => void;
  state.gate = new Promise<void>(resolve => { release = resolve; });
  state.failure = scenario;
  state.unranked = scenario === "unranked";
  const output = new PassThrough();
  let html = "";
  output.on("data", chunk => { html += chunk.toString(); });
  const ended = new Promise<void>(resolve => output.on("end", resolve));
  let shellReady!: () => void;
  const ready = new Promise<void>(resolve => { shellReady = resolve; });
  const errors: unknown[] = [];
  const stream = renderToPipeableStream(React.createElement(Layout, {}, React.createElement("main", {}, "Page immédiatement visible")), {
    onShellReady() { stream.pipe(output); shellReady(); },
    onError(error) { errors.push(error); },
  });
  try {
    await ready;
    // Mission's async entry guard may stream its fallback before the content.
    if (!html.includes("Page immédiatement visible")) await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Main content blocked by sidebar")), 1000);
      function available() { if (html.includes("Page immédiatement visible")) { clearTimeout(timer); output.off("data", available); resolve(); } }
      output.on("data", available);
      available();
    });
    assert.match(html, /Page immédiatement visible/);
    assert.match(html, /Chargement du profil/);
    assert.doesNotMatch(html, /PublicPlayer|private@example/);
    release();
    await ended;
    assert.match(html, /Page immédiatement visible/);
    assert.match(html, /Navigation produit/);
    assert.doesNotMatch(html, /private@example|email|OtherPlayer/);
    assert.deepEqual(errors, [], `${scenario}: no route or sidebar rendering error`);
    if (scenario === "identity" || scenario === "progression") {
      assert.doesNotMatch(html, /PublicPlayer|Niveau|Non classé|sidebar-player-summary/);
    } else {
      assert.match(html, /PublicPlayer/);
      assert.match(html, /Niveau <!-- -->23/);
      if (scenario === "ranked") assert.match(html, /4e en ligue/);
      if (scenario === "unranked") assert.match(html, /Non classé/);
      if (scenario === "league") assert.doesNotMatch(html, /Non classé|en ligue| · /);
    }
  } finally { release(); stream.abort(); }
  console.log(`PASS ${name} layout streaming: ${scenario}, main/navigation usable, no rendering errors or private data`);
}
