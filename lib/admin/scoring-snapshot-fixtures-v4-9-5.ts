/** Synthetic fixtures for the admin lab. No player IDs or DB reads. */
import type {CaptureTraceV495, DraftSnapshotV495, AuthoritativeAttemptV495} from "./scoring-snapshot-protocol-v4-9-5";

const hash = (character: string) => `sha256:${character.repeat(64)}`;
const userId = "fictional-user", missionRunId = "fictional-mission-run";
const release = "synthetic-release-v3";
const before: DraftSnapshotV495 = {
  contractVersion: "v4.9.5-draft-1", boundary: "before_first_authoritative_answer",
  userId, missionRunId, modelVersion: "candidate-4-stability-draft",
  configHash: hash("c"), evidenceHash: hash("a"), contentReleaseId: release,
  boundaryAttemptId: "answer-1", revision: 100,
  capturedAt: "2026-10-16T10:00:59.000Z", globalRating: 480, confidenceIndex: .31,
  observedDomains: [{domainId:"sciences",rating:480,confidenceIndex:.31}],
};
const after: DraftSnapshotV495 = {
  ...before, boundary: "after_last_authoritative_answer",
  boundaryAttemptId:"answer-3", revision:103,
  evidenceHash: hash("b"), capturedAt: "2026-10-16T10:01:32.000Z",
  globalRating: 502, confidenceIndex:.34,
  observedDomains:[{domainId:"sciences",rating:502,confidenceIndex:.34}],
};
const attempts: AuthoritativeAttemptV495[] = [
  {id:"answer-1",userId,missionRunId,stepId:"step-1",revision:101,recordedAt:"2026-10-16T10:01:00.000Z",contentReleaseId:release,presentationHash:hash("d"),isCorrect:true},
  {id:"answer-2",userId,missionRunId,stepId:"step-2",revision:102,recordedAt:"2026-10-16T10:01:15.000Z",contentReleaseId:release,presentationHash:hash("e"),isCorrect:false},
  {id:"answer-3",userId,missionRunId,stepId:"step-3",revision:103,recordedAt:"2026-10-16T10:01:30.000Z",contentReleaseId:release,presentationHash:hash("f"),isCorrect:true},
];
function base():CaptureTraceV495 {return {
  provenance:"synthetic_fixture", userId, missionRunId, contentReleaseId:release, missionStatus:"completed",
  startedAt:"2026-10-16T10:00:00.000Z",completedAt:"2026-10-16T10:01:31.000Z",
  expectedStepIds:["step-1","step-2","step-3"], before, after, attempts,
  ledger:attempts.map(a=>({id:a.id,userId,missionRunId,revision:a.revision,kind:"mission_answer" as const})),
};}
export type ScenarioV495={id:string;title:string;description:string;trace:CaptureTraceV495};
export const SNAPSHOT_SCENARIOS_V495:readonly ScenarioV495[] = [
  {id:"happy",title:"Mission sans conflit",description:"Trois reponses autoritaires, une seule configuration et aucune interruption.",trace:base()},
  {id:"retry",title:"Rejeu idempotent",description:"La premiere reponse est soumise deux fois avec le meme identifiant et les memes donnees.",trace:{...base(),attempts:[...attempts,attempts[0]]}},
  {id:"overlap",title:"Diagnostic concurrent",description:"Une reponse de diagnostic intervient pendant les trois etapes de mission.",trace:{...base(),attempts:[attempts[0],{...attempts[1],revision:103},{...attempts[2],revision:104}],after:{...after,revision:104},ledger:[{id:"answer-1",userId,missionRunId,revision:101,kind:"mission_answer"},{id:"diagnostic-1",userId,missionRunId:null,revision:102,kind:"diagnostic_answer"},{id:"answer-2",userId,missionRunId,revision:103,kind:"mission_answer"},{id:"answer-3",userId,missionRunId,revision:104,kind:"mission_answer"}]}},
  {id:"missing-version",title:"Version de question absente",description:"Une presentation de question n'a pas d'empreinte immuable de version.",trace:{...base(),attempts:attempts.map((a,i)=>i===1?{...a,presentationHash:null}:a)}},
  {id:"cross-run",title:"Autre mission",description:"Le snapshot final revendique un autre identifiant de mission.",trace:{...base(),after:{...after,missionRunId:"other-run"}}},
  {id:"late-before",title:"Photo avant tardive",description:"La photo avant a ete prise apres la premiere reponse.",trace:{...base(),before:{...before,capturedAt:"2026-10-16T10:01:03.000Z"}}},
  {id:"configuration",title:"Modele modifie",description:"La version des parametres du calcul change au milieu de la mission.",trace:{...base(),after:{...after,configHash:hash("9")}}},
  {id:"duplicate-conflict",title:"Rejeu contradictoire",description:"La meme reponse revient avec une correction contradictoire.",trace:{...base(),attempts:[...attempts,{...attempts[0],isCorrect:false}]}},
  {id:"pending",title:"Capture finale absente",description:"Le debut a ete observe, mais la preuve finale manque.",trace:{...base(),after:null}},
  {id:"coverage",title:"Nouveau domaine decouvert",description:"La moyenne globale change de couverture et ne doit pas produire un faux delta comparable.",trace:{...base(),after:{...after,observedDomains:[...after.observedDomains,{domainId:"histoire",rating:350,confidenceIndex:.17}]}}},
  {id:"untrusted",title:"Origine non certifiee",description:"Un objet externe valide en apparence n'est pas une preuve de transaction.",trace:{...base(),provenance:"unverified_external_payload"}},
] as const;
