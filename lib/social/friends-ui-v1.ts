import type { FriendCandidateV1, FriendMutationResultV1, FriendsOverviewV1 } from "./friends-v1";

export type FriendsSearchV1 = { candidates: FriendCandidateV1[]; overview: FriendsOverviewV1 | null; error: string | null };
export type FriendsFeedbackV1 = { message: string; overview: FriendsOverviewV1 | null };
export const FRIEND_RELATION_LABELS_V1 = {
  none: "", outgoing_pending: "Demande envoyée", incoming_pending: "Demande reçue", friend: "Ami",
} as const;
export const FRIEND_MESSAGES_V1: Record<FriendMutationResultV1, string> = {
  unauthenticated: "Reconnecte-toi pour retrouver tes amis.",
  unavailable: "Impossible pour le moment. Réessaie dans un instant.",
  invalid: "Cette demande n’est pas disponible. Actualise la page.",
  identity_required: "Choisis ton username public pour ajouter des amis.",
  not_found: "Ce joueur ou cette demande n’est plus disponible.",
  self_add: "Cherche un autre joueur pour agrandir ton cercle.",
  already_friends: "Vous êtes déjà amis !",
  pending_outgoing: "Ta demande est déjà envoyée.",
  incoming_pending: "Ce joueur t’a déjà envoyé une demande. Retrouve-la dans les demandes reçues.",
  sent: "Demande envoyée !", forbidden: "Cette demande n’est plus disponible.",
  not_pending: "Cette demande a déjà été traitée.", accepted: "Un nouvel ami rejoint ton cercle !",
  declined: "Demande refusée.", cancelled: "Demande annulée.", removed: "Ce joueur a été retiré de tes amis.",
};
