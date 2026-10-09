import { Suspense } from "react";
import Link from "next/link";
import { DailyChallengeVisibilitySettingsV13 } from "@/components/daily-challenge/daily-challenge-visibility-settings-v1-3";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { getDailyChallengeHistoryV1, getDailyChallengeResultV1, getDailyChallengeStateV1 } from "@/lib/daily-challenge/daily-challenge-v1";
import { DailyChallengePlayerV1 } from "@/components/daily-challenge/daily-challenge-player-v1";
import { DailyChallengeResultV1 } from "@/components/daily-challenge/daily-challenge-result-v1";
async function Content(){await requirePlayerEntryV1("/protected/daily-challenge");let state:Record<string,unknown>;try{state=await getDailyChallengeStateV1()}catch{state={status:"unavailable"}}const result=state.status==="completed"&&typeof state.runId==="string"?await getDailyChallengeResultV1(state.runId):null;const history=result?await getDailyChallengeHistoryV1():[];return <main className="mx-auto max-w-2xl space-y-4 px-4 pb-8 pt-16"><Link className="progression-link inline-flex min-h-11 items-center" href="/protected/daily-challenge/leaderboard">Classement d’hier</Link><Suspense fallback={<p className="text-sm">Ton résultat peut figurer au classement du lendemain. Chargement de ta préférence de pseudonyme…</p>}><DailyChallengeVisibilitySettingsV13 /></Suspense>{state.status==="unavailable"?<p>Le défi du jour est momentanément indisponible.</p>:result?<DailyChallengeResultV1 result={result} history={history}/>:<DailyChallengePlayerV1 initial={state}/>}</main>}
export default function Page(){return <Suspense fallback={<main className="px-4 pt-16">Chargement du défi…</main>}><Content/></Suspense>}
