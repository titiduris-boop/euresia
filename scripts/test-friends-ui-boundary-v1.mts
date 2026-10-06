import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import "./player-progression-test-runtime.mts";
import React from "react";
import { renderToReadableStream, registerClientReference } from "next/dist/compiled/react-server-dom-webpack/server.node.js";

const actorId = "12345678-1234-1234-1234-123456789012";
const requestId = "87654321-4321-4321-4321-210987654321";
const privateFields = { id: actorId, email: "private@example.com", phone: "private-phone", display_name: "Private-name", user_metadata: { secret: "private-metadata" }, service_role: "private-service", sql: "duplicate key private SQL" };
const rawOverview = { ...privateFields,
  received: [{ username: "Incoming", requestId, ...privateFields }],
  sent: [{ username: "Outgoing", requestId, ...privateFields }],
  friends: [{ username: "Friendly", ...privateFields }],
};
const publicOverview = { received: [{ username: "Incoming", requestId }], sent: [{ username: "Outgoing", requestId }], friends: [{ username: "Friendly" }] };
const state = { user: { id: actorId } as { id: string } | null, calls: [] as { name: string; args: Record<string, string> }[], revalidated: [] as string[], entry: [] as string[], outcome: "sent", error: false };
Object.assign(globalThis, { friendsBoundary: state, friendsBoundaryRaw: rawOverview,
  friendsBoundaryClient: registerClientReference(() => {}, "friends-ui", "FriendsOverview"),
});
registerHooks({ resolve(specifier, context, next) {
  const mocks: Record<string, string> = {
    "@/lib/auth/request-user-v1": `export async function getRequestUserV1(){return {data:{user:globalThis.friendsBoundary.user},error:null}}`,
    "@/lib/supabase/admin": `export function createAdminClient(){return {rpc:async(name,args)=>{const s=globalThis.friendsBoundary;s.calls.push({name,args});return {data:name==='get_friends_overview_v1'?globalThis.friendsBoundaryRaw:name==='search_friend_candidates_v1'?[{username:'Candidate',relation_state:'none',...globalThis.friendsBoundaryRaw}]:s.outcome,error:s.error?{message:'duplicate key private SQL'}:null}}}}`,
    "@/lib/progression/require-player-entry-v1": `export async function requirePlayerEntryV1(path){globalThis.friendsBoundary.entry.push(path)}`,
    "@/components/friends/friends-overview": `export const FriendsOverview=globalThis.friendsBoundaryClient;`,
    "@/lib/social/duels-v1": `export async function getDuelsOverviewV1(){return {received:[],toPlay:[],waiting:[],completed:[]}}`,
    "next/cache": `export const revalidatePath=path=>globalThis.friendsBoundary.revalidated.push(path);`,
  };
  return mocks[specifier] ? { url: "data:text/javascript," + encodeURIComponent(mocks[specifier]), shortCircuit: true } : next(specifier, context);
} });
function assertPrivateAbsent(value: string) {
  assert.doesNotMatch(value, /12345678-1234|private@example|private-phone|Private-name|private-metadata|private-service|duplicate key|user_metadata|service_role|display_name/);
}
const { default: FriendsPage } = await import("../app/protected/social/page.tsx");
const stream = await renderToReadableStream(React.createElement(FriendsPage), {
  "friends-ui": { id: "friends-ui", chunks: [], name: "FriendsOverview" },
});
const payload = await new Response(stream).text();
assertPrivateAbsent(payload);
const boundaryLine = payload.split('\n').find(line => line.includes('"initialOverview"'));
assert.ok(boundaryLine);
assert.deepEqual(JSON.parse(boundaryLine.slice(boundaryLine.indexOf(':') + 1))[3].initialOverview, publicOverview, "Real RSC client props use only the public Phase 1 projection");
assert.deepEqual(state.entry, ["/protected/social"]);
const actions = await import("../app/protected/friends/actions.ts");
assert.deepEqual(await actions.refreshFriendsV1(), publicOverview);
assert.deepEqual(await actions.searchFriendsV1("Can"), { candidates: [{ username: "Candidate", relationState: "none" }], overview: publicOverview, error: null });
for (const [fn, value, rpc, outcome] of [
  [actions.sendFriendV1, "Candidate", "send_friend_request_v1", "sent"],
  [actions.acceptFriendV1, requestId, "accept_friend_request_v1", "accepted"],
  [actions.declineFriendV1, requestId, "decline_friend_request_v1", "declined"],
  [actions.cancelFriendV1, requestId, "cancel_friend_request_v1", "cancelled"],
  [actions.removeFriendUiV1, "Friendly", "remove_friend_v1", "removed"],
] as const) {
  state.outcome = outcome;
  const before = state.calls.length;
  const response = await fn(value); assertPrivateAbsent(JSON.stringify(response));
  assert.deepEqual(response.overview, publicOverview);
  assert.equal(state.calls[before].name, rpc); assert.equal(state.calls[before].args.p_actor_id, actorId);
  assert.ok(state.revalidated.includes("/protected/social"));
  state.error = true; assertPrivateAbsent(JSON.stringify(await fn(value))); state.error = false;
  state.user = null;
  const anonymous = await fn(value); assert.equal(anonymous.message, "Reconnecte-toi pour retrouver tes amis."); assert.equal(anonymous.overview, null);
  state.user = { id: actorId };
}
for (const fn of [actions.acceptFriendV1, actions.declineFriendV1, actions.cancelFriendV1]) {
  for (const value of [null, 42, {}, "", "not-a-request", "x".repeat(10000)]) {
    const before = state.calls.length;
    const result = await fn(value as string); assertPrivateAbsent(JSON.stringify(result));
    assert.ok(state.calls.slice(before).every(call => call.name === "get_friends_overview_v1"), "Malformed request IDs never reach mutation RPCs");
  }
}
for (const fn of [actions.sendFriendV1, actions.removeFriendUiV1]) {
  for (const value of [null, 42, {}, "ab", "someone@example.com", "x".repeat(21)]) {
    const before = state.calls.length; assertPrivateAbsent(JSON.stringify(await fn(value as string)));
    assert.ok(state.calls.slice(before).every(call => call.name === "get_friends_overview_v1"));
  }
}
console.log("PASS real RSC payload and action serialization: hostile private fields stripped by actual Phase 1; session actor, anonymous access, malformed inputs, sanitized errors and revalidation");
