import "server-only";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { createAdminClient } from "@/lib/supabase/admin";

export type FriendRelationV1 = "none" | "outgoing_pending" | "incoming_pending" | "friend";
export type FriendCandidateV1 = { username: string; relationState: FriendRelationV1 };
export type FriendRequestV1 = { requestId: string; username: string };
export type FriendsOverviewV1 = {
  received: FriendRequestV1[];
  sent: FriendRequestV1[];
  friends: { username: string }[];
};
export type FriendMutationResultV1 = "unauthenticated" | "unavailable" | "invalid" | "identity_required" |
  "not_found" | "self_add" | "already_friends" | "pending_outgoing" | "incoming_pending" |
  "sent" | "forbidden" | "not_pending" | "accepted" | "declined" | "cancelled" | "removed";
const relations = new Set<string>(["none", "outgoing_pending", "incoming_pending", "friend"]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const username = /^[A-Za-z0-9_]{3,20}$/;
const readError = () => new Error("Impossible de lire les relations amicales.");
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw readError();
  return value as Record<string, unknown>;
}
function publicUsername(value: unknown): string {
  if (typeof value !== "string" || !username.test(value)) throw readError();
  return value;
}
async function actor() {
  const { data: { user }, error } = await getRequestUserV1();
  return error ? null : user?.id ?? null;
}
async function read(name: string, parameters: Record<string, string> = {}): Promise<unknown> {
  try {
    const id = await actor();
    if (!id) throw readError();
    const { data, error } = await createAdminClient().rpc(name, { ...parameters, p_actor_id: id });
    if (error) throw readError();
    return data;
  } catch { throw readError(); }
}
/** Reconstruct the public projection; never forward raw Supabase records. */
export async function searchFriendCandidatesV1(query: string): Promise<FriendCandidateV1[]> {
  if (typeof query !== "string" || query.trim().length < 3 || query.trim().length > 20) return [];
  const data = await read("search_friend_candidates_v1", { p_query: query.trim() });
  if (!Array.isArray(data) || data.length > 10) throw readError();
  return data.map(value => {
    const row = record(value);
    if (typeof row.relation_state !== "string" || !relations.has(row.relation_state)) throw readError();
    return { username: publicUsername(row.username), relationState: row.relation_state as FriendRelationV1 };
  });
}
export async function getFriendsOverviewV1(): Promise<FriendsOverviewV1> {
  const data = record(await read("get_friends_overview_v1"));
  function requests(value: unknown): FriendRequestV1[] {
    if (!Array.isArray(value)) throw readError();
    return value.map(item => {
      const row = record(item);
      if (typeof row.requestId !== "string" || !uuid.test(row.requestId)) throw readError();
      return { requestId: row.requestId, username: publicUsername(row.username) };
    });
  }
  if (!Array.isArray(data.friends)) throw readError();
  return {
    received: requests(data.received), sent: requests(data.sent),
    friends: data.friends.map(item => ({ username: publicUsername(record(item).username) })),
  };
}
async function mutate(name: string, parameters: Record<string, string>, outcomes: string[]): Promise<FriendMutationResultV1> {
  try {
    const id = await actor();
    if (!id) return "unauthenticated";
    const { data, error } = await createAdminClient().rpc(name, { ...parameters, p_actor_id: id });
    if (error || typeof data !== "string" || !outcomes.includes(data)) return "unavailable";
    return data as FriendMutationResultV1;
  } catch { return "unavailable"; }
}
export async function sendFriendRequestV1(targetUsername: string): Promise<FriendMutationResultV1> {
  if (typeof targetUsername !== "string" || !username.test(targetUsername.trim())) return "invalid";
  return mutate("send_friend_request_v1", { p_username: targetUsername.trim() },
    ["identity_required", "not_found", "self_add", "already_friends", "pending_outgoing", "incoming_pending", "sent"]);
}
export async function removeFriendV1(targetUsername: string): Promise<FriendMutationResultV1> {
  if (typeof targetUsername !== "string" || !username.test(targetUsername.trim())) return "invalid";
  return mutate("remove_friend_v1", { p_username: targetUsername.trim() }, ["not_found", "self_add", "removed"]);
}
async function respond(action: "accept" | "decline" | "cancel", requestId: string) {
  if (typeof requestId !== "string" || !uuid.test(requestId)) return "invalid" as const;
  const outcome = { accept: "accepted", decline: "declined", cancel: "cancelled" }[action];
  return mutate(`${action}_friend_request_v1`, { p_request_id: requestId }, ["not_found", "forbidden", "not_pending", outcome]);
}
export const acceptFriendRequestV1 = (requestId: string) => respond("accept", requestId);
export const declineFriendRequestV1 = (requestId: string) => respond("decline", requestId);
export const cancelFriendRequestV1 = (requestId: string) => respond("cancel", requestId);
