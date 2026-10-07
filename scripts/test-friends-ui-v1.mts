import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { spawnSync } from "node:child_process";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import "./player-progression-test-runtime.mts";

const read = (p: string) => readFileSync(p, "utf8");
const requestId = "87654321-4321-4321-4321-210987654321";
const overview = {received: [{username: "Incoming", requestId}], sent: [{username: "Outgoing", requestId}], friends: [{username: "Friendly"}]};
const state = { values: [] as unknown[], cursor: 0, calls: [] as unknown[], outcome: "sent", error: false, revalidated: [] as string[], runtime: false, refs: [] as { current: unknown }[], refCursor: 0,
  searchGate: null as Promise<void> | null, mutationGate: null as Promise<void> | null, searchThrow: false, searchTransportError: false };
Object.assign(globalThis, { friendsUiTest: state, friendsUiOverview: overview, friendsUiHooks: {
  useState(initial: unknown) { const i = state.cursor++; if (!(i in state.values) && state.runtime) state.values[i] = initial;
    return [i in state.values ? state.values[i] : initial, (value: unknown) => { if (state.runtime) state.values[i] = typeof value === "function" ? (value as (previous: unknown) => unknown)(state.values[i]) : value; }]; },
  useRef(initial: unknown) {
    if (!state.runtime) return {current: initial};
    const i = state.refCursor++; return state.refs[i] ??= {current: initial};
  },
} });
registerHooks({ resolve(specifier, context, next) {
  let source: string | undefined;
  if (specifier === "react" && context.parentURL?.endsWith("/friends-overview.tsx")) source = "export const {useState,useRef}=globalThis.friendsUiHooks;";
  if (specifier === "@/app/protected/friends/actions" && context.parentURL?.endsWith("/friends-overview.tsx")) source = `
    import * as actions from ${JSON.stringify(new URL("../app/protected/friends/actions.ts", import.meta.url).href)};
    export const {refreshFriendsV1,sendFriendV1,acceptFriendV1,declineFriendV1,cancelFriendV1,removeFriendUiV1}=actions;
    export async function searchFriendsV1(query){if(globalThis.friendsUiTest.searchTransportError)throw Error('Transport interrupted');return actions.searchFriendsV1(query);}`;
  if (specifier === "next/navigation") source = "export const usePathname=()=>'/protected/friends'; export const useRouter=()=>({push(){},refresh(){}});";
  if (specifier === "@/app/protected/duels/actions") source = "export async function createDuelActionV1(){return {ok:true,message:\"Invitation envoyée !\"}};export async function respondDuelActionV1(){return {ok:true,message:\"OK\"}}";
  if (specifier === "next/cache") source = "export const revalidatePath=p=>globalThis.friendsUiTest.revalidated.push(p);";
  if (specifier === "@/lib/social/friends-v1") source = `
    const s=globalThis.friendsUiTest;
    export async function getFriendsOverviewV1(){if(s.error)throw Error('SQL private secret');return globalThis.friendsUiOverview;}
    export async function searchFriendCandidatesV1(q){s.calls.push(['search',q]);if(s.searchGate)await s.searchGate;if(s.error||s.searchThrow)throw Error('SQL private secret');return [{username:'Candidate',relationState:'none'}];}
    ${["sendFriendRequestV1", "acceptFriendRequestV1", "declineFriendRequestV1", "cancelFriendRequestV1", "removeFriendV1"].map(name => `export async function ${name}(value){s.calls.push(['${name}',value]);if(s.mutationGate)await s.mutationGate;return s.outcome;}`).join("\n")}`;
  return source ? {url: "data:text/javascript," + encodeURIComponent(source), shortCircuit: true} : next(specifier, context);
} });
const actions = await import("../app/protected/friends/actions.ts");
for (const q of ["", "a", "ab", "  ab ", "a".repeat(21)]) {
  const before = state.calls.length; assert.deepEqual((await actions.searchFriendsV1(q)).candidates, []); assert.equal(state.calls.length, before);
}
assert.equal((await actions.searchFriendsV1("Can")).candidates.length, 1);
state.error = true; assert.doesNotMatch(JSON.stringify(await actions.searchFriendsV1("Can")), /SQL|private|secret/); state.error = false;
const { FRIEND_MESSAGES_V1 } = await import("../lib/social/friends-ui-v1.ts");
for (const [fn, value, outcome] of [
  [actions.sendFriendV1, "Candidate", "sent"], [actions.acceptFriendV1, requestId, "accepted"],
  [actions.declineFriendV1, requestId, "declined"], [actions.cancelFriendV1, requestId, "cancelled"], [actions.removeFriendUiV1, "Friendly", "removed"],
] as const) {
  state.outcome = outcome; const result = await fn(value);
  assert.equal(result.message, FRIEND_MESSAGES_V1[outcome]); assert.deepEqual(result.overview, overview);
  assert.ok(state.revalidated.includes("/protected/social"));
}
for (const outcome of Object.keys(FRIEND_MESSAGES_V1)) {
  state.outcome = outcome; assert.equal((await actions.sendFriendV1("Candidate")).message, FRIEND_MESSAGES_V1[outcome as keyof typeof FRIEND_MESSAGES_V1]);
}
state.error = true; assert.equal((await actions.sendFriendV1("Candidate")).overview, null); state.error = false;
console.log("PASS actions: short searches make no calls, five Phase 1 delegates, every controlled outcome, refresh errors and revalidation");
const { FriendsOverview } = await import("../components/friends/friends-overview.tsx");
const candidates = ["none", "outgoing_pending", "incoming_pending", "friend"].map((relationState, i) => ({username: i === 2 ? "Incoming" : `Player_${i}`, relationState}));
function render(values: unknown[] = [], initialOverview: unknown = overview) {
  state.values = values; state.cursor = 0;
  return renderToStaticMarkup(React.createElement(FriendsOverview, { initialOverview } as never));
}
const html = render([overview, "Pla", candidates, true, null, "", false]);
const suggestionList = html.match(/<ul id="friend-search-results" role="listbox"[^>]*>(.*?)<\/ul>/)?.[1];
assert.ok(suggestionList, "Suggestion list renders as a listbox");
assert.match(suggestionList, /^<li id="friend-candidate-0" role="option" aria-selected="false"/);
assert.match(suggestionList, /<li id="friend-candidate-1" role="option" aria-selected="false"/);
assert.doesNotMatch(suggestionList, /<div[^>]*role="option"|<div[^>]*id="friend-candidate-/,
  "Listbox options must be direct li children, never div wrappers");
for (const text of ["Trouver un joueur", "Ajouter", "Demande envoyée", "Demande reçue", "Accepter", "Refuser", "Annuler", "Retirer", "Défier", "Mes amis", "En attente"]) assert.ok(html.includes(text), text);
assert.match(html, /friends.webp/); assert.match(html, /<button[^>]*aria-label="Défier/); assert.doesNotMatch(html, /<button[^>]*disabled=""[^>]*aria-label="Défier/);
assert.doesNotMatch(html, />none<|outgoing_pending|incoming_pending|email|phone|display_name|user_metadata|service_role|actorId|auth UUID|solution|secret|87654321-4321/);
assert.match(html, /for="friend-username"/); assert.match(html, /autocomplete="off"/i); assert.match(html, /aria-live="polite"/); assert.match(html, /focus-visible:ring/);
for (const query of ["", "a", "ab"]) assert.match(render([overview, query]), /<button[^>]*type="submit"[^>]*disabled=""/);
assert.match(render([overview, "Pla", [], true]), /Aucun joueur trouvé/);
assert.match(render([overview, "Pla", [], false, "La recherche est indisponible."]), /role="alert"/);
assert.match(render([overview, "Pla", candidates, true, null, "", true]), /Un instant/);
assert.match(render([], {received: [], sent: [], friends: []}), /Aucune demande pour le moment/);
assert.match(render([], null), /Réessayer/);
console.log("PASS rendered states: relations and all controls, loading/empty/error, active challenge, public HTML, labels/live/focus/touch");
const navSource = read("components/product-navigation-v1.tsx");
const { ProductNavigationLinksV1, PRODUCT_DESTINATIONS_V1 } = await import("../components/product-navigation-v1.tsx");
const nav = renderToStaticMarkup(React.createElement(ProductNavigationLinksV1, {pathname: "/protected/social"}));
assert.equal(PRODUCT_DESTINATIONS_V1.length, 6); assert.match(nav, /friends.webp/); assert.match(nav, /<a(?=[^>]*href="\/protected\/social")(?=[^>]*aria-current="page")[^>]*>/);
assert.match(nav, /grid-cols-5/); assert.doesNotMatch(nav, /grid-cols-7/);
assert.equal((nav.match(/class="product-navigation-item flex /g) ?? []).length, 5);
assert.equal((nav.match(/class="product-navigation-item hidden lg:flex/g) ?? []).length, 2);
for (const contract of [/DropdownMenuTrigger asChild/, /DropdownMenuContent side="top"/, /Social/, /slice\(4\)/, /min-h-11/, /safe-area-inset-bottom/, /lg:w-\[232px\]/]) assert.match(navSource, contract);
assert.ok(existsSync("app/protected/friends/page.tsx"));
const ui = read("components/friends/friends-overview.tsx"), server = read("app/protected/friends/actions.ts");
assert.match(ui, /locked.current = true/); assert.match(ui, /version !== generation.current/);
assert.doesNotMatch(ui + server, /lucide|actorId|\.rpc\(|supabase|service_role|email|user_metadata/);
assert.match(read("app/protected/friends/page.tsx"), /redirect\("\/protected\/social"\)/);
console.log("PASS shell: seven desktop links, five visible mobile items, Plus Radix menu (focus/Escape/outside dismissal), active Duels, safe area and server action boundary");


// Execute the real client handlers with persistent state/refs and delayed server replies.
// This exercises same-tick clicks and stale results without copying the controller logic.
function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>(done => { resolve = done; });
  return { promise, resolve };
}
function resetController(values: unknown[] = []) {
  state.runtime = true; state.values = values; state.refs = []; state.calls = [];
  state.searchGate = null; state.mutationGate = null; state.searchThrow = false; state.searchTransportError = false; state.error = false;
}
function tree() {
  state.cursor = 0; state.refCursor = 0;
  return FriendsOverview({ initialOverview: overview });
}
type ElementProps = { children?: React.ReactNode; [key: string]: unknown };
function elements(node: React.ReactNode): React.ReactElement<ElementProps>[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!React.isValidElement<ElementProps>(node)) return [];
  return [node, ...elements(node.props.children)];
}
function control(predicate: (props: ElementProps) => boolean) {
  const found = elements(tree()).find(element => predicate(element.props));
  assert.ok(found, "Production control must exist"); return found.props;
}
function change(value: string) {
  (control(props => props.id === "friend-username").onChange as (event: unknown) => void)({ target: { value } });
}
function submit() {
  (control(props => typeof props.onSubmit === "function").onSubmit as (event: unknown) => void)({ preventDefault() {} });
}
const flush = () => new Promise<void>(resolve => setImmediate(resolve));
for (const [label, delegate, outcome] of [
  ["Ajouter : Player_0", "sendFriendRequestV1", "sent"],
  ["Accepter : Incoming", "acceptFriendRequestV1", "accepted"],
  ["Refuser : Incoming", "declineFriendRequestV1", "declined"],
  ["Annuler : Outgoing", "cancelFriendRequestV1", "cancelled"],
  ["Retirer : Friendly", "removeFriendV1", "removed"],
] as const) {
  resetController([overview, "Pla", candidates, true, null, "", false]);
  state.outcome = outcome; const gate = deferred(); state.mutationGate = gate.promise;
  const click = control(props => props["aria-label"] === label).onClick as () => void;
  click(); click();
  assert.equal(state.calls.filter(call => (call as string[])[0] === delegate).length, 1, `${label}: same-tick guard`);
  gate.resolve(); await flush(); await flush();
  assert.equal(state.values[5], FRIEND_MESSAGES_V1[outcome]); assert.equal(state.values[6], false);
}
for (const nextQuery of ["", "a", "ab", "Second"]) {
  resetController(); change("First"); const gate = deferred(); state.searchGate = gate.promise;
  submit(); change(nextQuery);
  assert.equal(state.calls.filter(call => (call as string[])[0] === "search").length, 1, "Typing schedules a later debounced request");
  gate.resolve(); await flush(); await flush();
  assert.deepEqual(state.values[2], [], "Stale A result never reappears after editing or clearing");
  assert.equal(state.values[3], false); assert.equal(state.values[6], nextQuery === "Second");
  if (nextQuery === "Second") { state.searchGate = null; submit(); await flush(); assert.equal(state.values[3], true); }
}
resetController([overview, "Pla", candidates, true, null, "", false]);
state.outcome = "unavailable";
(control(props => props["aria-label"] === "Ajouter : Player_0").onClick as () => void)();
await flush(); await flush();
assert.deepEqual(state.values[0], overview, "Failed mutation never creates an optimistic friend or request");
assert.equal(state.values[5], FRIEND_MESSAGES_V1.unavailable);

resetController([overview, "Pla", candidates, true, null, "", false]);
state.outcome = "sent"; state.searchTransportError = true;
(control(props => props["aria-label"] === "Ajouter : Player_0").onClick as () => void)();
await flush(); await flush();
assert.equal(state.values[5], FRIEND_MESSAGES_V1.sent, "Successful mutation keeps its success feedback when the follow-up search fails");
assert.deepEqual(state.values[2], [], "Failed follow-up search clears obsolete relation buttons");
assert.equal(typeof state.values[4], "string");
assert.deepEqual(state.values[0], overview, "Successful mutation retains the authoritative overview");
resetController([overview, "Pla", candidates, true, null, "", false, -1]);
const inputKey = control(props => props.id === "friend-username").onKeyDown as (event: unknown) => void;
inputKey({ key: "ArrowDown", preventDefault() {} }); assert.equal(state.values[7], 0, "ArrowDown moves the active result");
inputKey({ key: "ArrowDown", preventDefault() {} }); assert.equal(state.values[7], 1, "ArrowDown advances through results");
inputKey({ key: "ArrowUp", preventDefault() {} }); assert.equal(state.values[7], 0, "ArrowUp returns to the previous result");
const inputEnter = control(props => props.id === "friend-username").onKeyDown as (event: unknown) => void;
inputEnter({ key: "Enter", preventDefault() {} }); await flush();
assert.ok(state.calls.some(call => (call as string[])[0] === "sendFriendRequestV1" && (call as string[])[1] === "Player_0"), "Enter triggers the selected add action");
resetController([overview, "Pla", candidates, true, null, "", false, -1]);
const inputEscape = control(props => props.id === "friend-username").onKeyDown as (event: unknown) => void;
inputEscape({ key: "Escape", preventDefault() {} }); assert.deepEqual(state.values[2], [], "Escape closes and clears the suggestions");
resetController([overview, "Pla", candidates, true, null, "", false, -1]);
const option = control(props => props.role === "option" && props.id === "friend-candidate-1");
(option.onMouseEnter as () => void)(); assert.equal(state.values[7], 1, "Hover visibly activates a result");
state.runtime = false;
console.log("PASS production client handlers: five same-tick guards, A/B and clearing races, keyboard and hover selection, no optimistic state, successful mutation with failed search refresh");
const boundary = spawnSync(process.execPath, ["--conditions=react-server", "scripts/test-friends-ui-boundary-v1.mts"], { stdio: "inherit" });
if (boundary.error) throw boundary.error;
assert.equal(boundary.status, 0, "Real RSC privacy and real Foundation action boundary must pass");
