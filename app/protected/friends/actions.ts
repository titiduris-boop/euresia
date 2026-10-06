"use server";

import { revalidatePath } from "next/cache";
import {
  searchFriendCandidatesV1, getFriendsOverviewV1, sendFriendRequestV1, acceptFriendRequestV1,
  declineFriendRequestV1, cancelFriendRequestV1, removeFriendV1,
  type FriendMutationResultV1,
} from "@/lib/social/friends-v1";
import { FRIEND_MESSAGES_V1, type FriendsFeedbackV1, type FriendsSearchV1 } from "@/lib/social/friends-ui-v1";

export async function refreshFriendsV1() {
  try { return await getFriendsOverviewV1(); } catch { return null; }
}
export async function searchFriendsV1(query: string): Promise<FriendsSearchV1> {
  if (typeof query !== "string" || query.trim().length < 3 || query.trim().length > 20) {
    return { candidates: [], overview: null, error: null };
  }
  try {
    const [candidates, overview] = await Promise.all([searchFriendCandidatesV1(query), getFriendsOverviewV1()]);
    return { candidates, overview, error: null };
  } catch { return { candidates: [], overview: null, error: "La recherche est indisponible. Réessaie dans un instant." }; }
}
async function feedback(operation: Promise<FriendMutationResultV1>): Promise<FriendsFeedbackV1> {
  const result = await operation;
  revalidatePath("/protected/social"); revalidatePath("/protected/friends"); revalidatePath("/protected/duels");
  return { message: FRIEND_MESSAGES_V1[result], overview: await refreshFriendsV1() };
}
export async function sendFriendV1(username: string) { return feedback(sendFriendRequestV1(username)); }
export async function acceptFriendV1(requestId: string) { return feedback(acceptFriendRequestV1(requestId)); }
export async function declineFriendV1(requestId: string) { return feedback(declineFriendRequestV1(requestId)); }
export async function cancelFriendV1(requestId: string) { return feedback(cancelFriendRequestV1(requestId)); }
export async function removeFriendUiV1(username: string) { return feedback(removeFriendV1(username)); }
