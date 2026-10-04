import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { PassThrough } from "node:stream";
import React from "react";
import { renderToPipeableStream } from "react-dom/server";
import "./player-progression-test-runtime.mts";

let release!: () => void;
const gate = new Promise<void>(resolve => { release = resolve; });
Object.assign(globalThis, { __sidebarStreamGate: gate });
registerHooks({ resolve(specifier, context, next) {
  const mocks: Record<string, string> = {
    "next/navigation": "export const usePathname=()=>'/protected';export const useRouter=()=>({replace(){},refresh(){}});",
    "@/lib/auth/public-identity-v1": "export const getCurrentPublicIdentityV1=async()=>({username:'PublicPlayer',email:'private@example.invalid'});",
    "@/lib/progression/player-progression-v1": "export const getPlayerProgressionV1=async()=>({xp:{playerProgress:{level:23}}});",
    "@/lib/gamification/weekly-league-v1": "export const getWeeklyLeagueV1=async()=>{await globalThis.__sidebarStreamGate;return {standings:[{rank:4,isCurrentUser:true}]}};",
  };
  if (mocks[specifier]) return { url: "data:text/javascript," + encodeURIComponent(mocks[specifier]), shortCircuit: true };
  return next(specifier, context);
} });
const { default: ProtectedLayout } = await import("../app/protected/layout.tsx");
const output = new PassThrough();
let html = "";
output.on("data", chunk => { html += chunk.toString(); });
const ended = new Promise<void>(resolve => output.on("end", resolve));
let shellReady!: () => void;
const ready = new Promise<void>(resolve => { shellReady = resolve; });
const errors: unknown[] = [];
const stream = renderToPipeableStream(React.createElement(ProtectedLayout, {}, React.createElement("main", {}, "Page immédiatement visible")), {
  onShellReady() { stream.pipe(output); shellReady(); },
  onError(error) { errors.push(error); },
});
try {
  await ready;
  assert.match(html, /Page immédiatement visible/);
  assert.match(html, /Chargement du profil/);
  assert.doesNotMatch(html, /PublicPlayer|private@example/);
  release();
  await ended;
  assert.match(html, /PublicPlayer/);
  assert.match(html, /Niveau <!-- -->23/);
  assert.match(html, /4e en ligue/);
  assert.doesNotMatch(html, /private@example|email/);
  assert.deepEqual(errors, []);
} finally { release(); stream.abort(); }
console.log("PASS real protected layout streaming: main and navigation before slow league, resolved public username/level/rank afterward, private email excluded");
