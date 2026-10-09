"use server";
import { revalidatePath } from "next/cache";
import { getDailyChallengeStateV1, startDailyChallengeV1, submitDailyChallengeAnswerV1 } from "@/lib/daily-challenge/daily-challenge-v1";
import { setDailyChallengeVisibilityV13 } from "@/lib/daily-challenge/daily-challenge-leaderboard-v1-3";
export async function dailyChallengeVisibilityActionV13(visible: boolean) {
 try {
  const saved = await setDailyChallengeVisibilityV13(visible);
  revalidatePath("/protected"); revalidatePath("/protected/daily-challenge"); revalidatePath("/protected/daily-challenge/leaderboard");
  return { visible: saved, error: null };
 } catch { return { visible: null, error: "Impossible d’enregistrer ta préférence." }; }
}
export async function dailyChallengeStateActionV1() { try { return { state: await getDailyChallengeStateV1(), error: null }; } catch { return { state: null, error: "Impossible de charger le défi du jour." }; } }
export async function startDailyChallengeActionV1() { try { const state = await startDailyChallengeV1(); revalidatePath("/protected"); return { runId: state.runId, error: null }; } catch { return { runId: null, error: "Impossible de démarrer le défi." }; } }
export async function submitDailyChallengeActionV1(runId: string, questionId: string, answer: Record<string, unknown>) {
 try { await submitDailyChallengeAnswerV1(runId, questionId, answer); revalidatePath("/protected"); return { state: await getDailyChallengeStateV1(), error: null }; }
 catch { try { return { state: await getDailyChallengeStateV1(), error: "État synchronisé. Ta progression est conservée." }; } catch { return { state: null, error: "Ta réponse n’a pas pu être confirmée. Réessaie." }; } }
}
