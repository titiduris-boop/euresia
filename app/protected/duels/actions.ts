"use server";
import { revalidatePath } from "next/cache";
import { createDuelV1, acceptDuelV1, declineDuelV1, cancelDuelV1, submitDuelAnswerV1, getDuelPlayStateV1 } from "@/lib/social/duels-v1";
const unavailable = "Ce défi n’est plus disponible ou un duel est déjà en cours. Actualise tes duels.";
function refresh() { revalidatePath("/protected/social"); revalidatePath("/protected/duels"); revalidatePath("/protected/friends"); }
export async function createDuelActionV1(username: string) {
  try { await createDuelV1(username); refresh(); return { ok: true, message: "Invitation envoyée !" }; }
  catch { return { ok: false, message: unavailable }; }
}
export async function respondDuelActionV1(duelId: string, action: "accept" | "decline" | "cancel") {
  try {
    if (action === "accept") await acceptDuelV1(duelId);
    else if (action === "decline") await declineDuelV1(duelId);
    else if (action === "cancel") await cancelDuelV1(duelId);
    else return { ok: false, message: unavailable };
    refresh(); return { ok: true, message: action === "accept" ? "Défi accepté !" : action === "decline" ? "Invitation refusée." : "Invitation annulée." };
  } catch { return { ok: false, message: unavailable }; }
}
export async function syncDuelActionV1(duelId: string) {
  try { return { state: await getDuelPlayStateV1(duelId), error: null }; }
  catch { return { state: null, error: "Impossible de reprendre ton duel. Réessaie." }; }
}
export async function submitDuelActionV1(duelId: string, questionId: string, answer: Record<string, unknown>) {
  try {
    await submitDuelAnswerV1(duelId, questionId, answer);
    refresh(); return { state: await getDuelPlayStateV1(duelId), error: null };
  } catch {
    // A second tab may already have consumed this question. Reconcile without grading feedback.
    try { return { state: await getDuelPlayStateV1(duelId), error: "État synchronisé. Vérifie ta question avant de continuer." }; }
    catch { return { state: null, error: "Ta réponse n’a pas pu être confirmée. Réessaie." }; }
  }
}
