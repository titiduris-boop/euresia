import { Suspense } from "react";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { getDailyChallengeHistoryV1, getDailyChallengeResultV1, getDailyChallengeStateV1 } from "@/lib/daily-challenge/daily-challenge-v1";
import { DailyChallengePlayerV1 } from "@/components/daily-challenge/daily-challenge-player-v1";
import { DailyChallengeResultV1 } from "@/components/daily-challenge/daily-challenge-result-v1";
async function Content(){await requirePlayerEntryV1("/protected/daily-challenge");let state:Record<string,unknown>;try{state=await getDailyChallengeStateV1()}catch{return <main className="mx-auto max-w-xl px-4 pt-16">Le défi du jour est momentanément indisponible.</main>}const result=state.status==="completed"&&typeof state.runId==="string"?await getDailyChallengeResultV1(state.runId):null;const history=result?await getDailyChallengeHistoryV1():[];return <main className="mx-auto max-w-2xl space-y-4 px-4 pb-8 pt-16">{result?<DailyChallengeResultV1 result={result} history={history}/>:<DailyChallengePlayerV1 initial={state}/>}</main>}
export default function Page(){return <Suspense fallback={<main className="px-4 pt-16">Chargement du défi…</main>}><Content/></Suspense>}
