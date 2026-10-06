import assert from "node:assert/strict";
import { registerHooks } from "node:module";
const actorId = "12345678-1234-1234-1234-123456789012";
const requestId = "87654321-4321-4321-4321-210987654321";
const state = { user: { id: actorId } as { id: string } | null, authError: null as unknown,
  data: null as unknown, error: null as unknown, calls: [] as { name: string; args: Record<string, string> }[] };
Object.assign(globalThis, { friendsTestState: state });
registerHooks({ resolve(specifier, context, next) {
  if (specifier === "server-only") return { url: "data:text/javascript,export {};", shortCircuit: true };
  if (specifier === "@/lib/auth/request-user-v1") return { url: "data:text/javascript," + encodeURIComponent(`export async function getRequestUserV1(){const s=globalThis.friendsTestState;return {data:{user:s.user},error:s.authError}}`), shortCircuit: true };
  if (specifier === "@/lib/supabase/admin") return { url: "data:text/javascript," + encodeURIComponent(`export function createAdminClient(){return {rpc:async(name,args)=>{const s=globalThis.friendsTestState;s.calls.push({name,args});return {data:s.data,error:s.error}}}}`), shortCircuit: true };
  return next(specifier, context);
} });
const f = await import("../lib/social/friends-v1.ts");
const privateFields = { email: "private@example.com", phone: "secret", display_name: "Private", id: actorId, user_metadata: { secret: true } };
state.data = [{ username: "Player_1", relation_state: "none", ...privateFields }];
assert.deepEqual(await f.searchFriendCandidatesV1("  Pla  "), [{ username: "Player_1", relationState: "none" }]);
assert.deepEqual(state.calls.at(-1), { name: "search_friend_candidates_v1", args: { p_query: "Pla", p_actor_id: actorId } });
for (const query of ["", "__", "ab", "a".repeat(21)]) {
  const before = state.calls.length; assert.deepEqual(await f.searchFriendCandidatesV1(query), []); assert.equal(state.calls.length, before);
}
await f.searchFriendCandidatesV1("___"); assert.equal(state.calls.at(-1)?.args.p_query, "___");
for (const relation of ["none", "incoming_pending", "outgoing_pending", "friend"]) {
  state.data = [{ username: "Player_1", relation_state: relation }];
  assert.equal((await f.searchFriendCandidatesV1("Pla"))[0].relationState, relation);
}
state.data = Array.from({length: 11}, () => ({username: "Player_1", relation_state: "none"}));
await assert.rejects(f.searchFriendCandidatesV1("Pla"), /Impossible de lire/);
state.data = { received: [{ requestId, username: "Received", ...privateFields }], sent: [{ requestId, username: "Sent", ...privateFields }], friends: [{ username: "Friend", ...privateFields }], ...privateFields };
assert.deepEqual(await f.getFriendsOverviewV1(), { received: [{requestId, username: "Received"}], sent: [{requestId, username: "Sent"}], friends: [{username: "Friend"}] });
for (const [operation, value, outcome, rpc, param] of [
  [f.sendFriendRequestV1, " Player_1 ", "sent", "send_friend_request_v1", "p_username"],
  [f.acceptFriendRequestV1, requestId, "accepted", "accept_friend_request_v1", "p_request_id"],
  [f.declineFriendRequestV1, requestId, "declined", "decline_friend_request_v1", "p_request_id"],
  [f.cancelFriendRequestV1, requestId, "cancelled", "cancel_friend_request_v1", "p_request_id"],
  [f.removeFriendV1, "Player_1", "removed", "remove_friend_v1", "p_username"],
] as const) {
  state.data = outcome; assert.equal(await operation(value), outcome);
  assert.deepEqual(state.calls.at(-1), {name: rpc, args: {[param]: value.trim(), p_actor_id: actorId}});
  state.error = {message: "raw SQL secret"}; assert.equal(await operation(value), "unavailable"); state.error = null;
  state.data = "raw SQL secret"; assert.equal(await operation(value), "unavailable");
  state.user = null; const before = state.calls.length; assert.equal(await operation(value), "unauthenticated"); assert.equal(state.calls.length, before); state.user = {id: actorId};
}
for (const operation of [f.acceptFriendRequestV1,f.declineFriendRequestV1,f.cancelFriendRequestV1]) {
  for (const value of ["", "invalid", actorId.slice(0,-1), "'", "\\abc", "x".repeat(10000), null, 42, {actorId}] as unknown[]) {
    const before=state.calls.length;
    assert.equal(await operation(value as string),"invalid");
    assert.equal(state.calls.length,before,"Malformed IDs must never reach SQL");
  }
}
state.data=[];
for (const query of ["abc","ABC","Ab_C","___","%%%","abc%","abc_","\\abc","'abc",'"abc',"  abc  "]) {
  assert.deepEqual(await f.searchFriendCandidatesV1(query),[]);
  assert.deepEqual(state.calls.at(-1)?.args,{p_query:query.trim(),p_actor_id:actorId});
}
for (const query of ["'",'"',"  ab  ","x".repeat(10000)]) {
  const before=state.calls.length; assert.deepEqual(await f.searchFriendCandidatesV1(query),[]); assert.equal(state.calls.length,before);
}
// Extra runtime arguments from a future caller cannot replace the authenticated actor.
state.data="sent";
const forgedCall=f.sendFriendRequestV1 as unknown as (name:string,actor:string)=>Promise<string>;
assert.equal(await forgedCall("Player_1","forged-actor"),"sent");
assert.equal(state.calls.at(-1)?.args.p_actor_id,actorId);
state.authError = {message: "expired"}; assert.equal(await f.sendFriendRequestV1("Player_1"), "unauthenticated");
await assert.rejects(f.getFriendsOverviewV1(), /Impossible de lire/);
console.log("Friends server layer: session actor, public projections, input bounds, all wrappers and controlled errors passed");
