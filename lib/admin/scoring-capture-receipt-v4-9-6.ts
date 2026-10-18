/**
 * Eurésia V4.9.6 — pure verification of a SANDBOX transaction envelope.
 * A matching envelope is NOT an authenticated historical score.
 * No Supabase client, no secrets, no side effects, no score calculation.
 */
export type SandboxEventV496 = Readonly<{
  eventId: string;
  userId: string;
  runId: string | null;
  stepId: string | null;
  kind: "mission_answer" | "diagnostic_answer" | "other_learning";
  revision: number;
  prevHash: string;
  chainHash: string;
  payloadHash: string;
  contentReleaseId: string | null;
  presentationHash: string | null;
}>;
export type SandboxBoundaryV496 = Readonly<{
  boundary: "before" | "after";
  userId: string;
  runId: string;
  revision: number;
  chainHash: string;
  boundaryEventId: string;
  contentReleaseId: string;
  modelVersion: string;
  configHash: string;
  /** POC never stores real scores. */
  score: null;
}>;
export type SandboxEnvelopeV496 = Readonly<{
  origin: "synthetic_lab_only" | "untrusted_external";
  userId: string;
  runId: string;
  expectedStepIds: readonly string[];
  contentReleaseId: string;
  modelVersion: string;
  configHash: string;
  captureOutcome: "envelope_consistent" | "blocked_overlap" | "pending";
  before: SandboxBoundaryV496 | null;
  after: SandboxBoundaryV496 | null;
  events: readonly SandboxEventV496[];
}>;
export type SandboxAssessmentV496 = Readonly<{
  status: "structurally_coherent_only" | "blocked" | "incomplete";
  failures: readonly string[];
  canonicalEventCount: number;
  historicallyAttested: false;
  historicalDelta: null;
  canActivateScoring: false;
}>;
const hash = (s:string|null|undefined):s is string => typeof s==="string" && /^sha256:[0-9a-f]{64}$/.test(s);
const validRevision = (n:number) => Number.isSafeInteger(n) && n>=0;
const matching = (a:SandboxEventV496,b:SandboxEventV496) =>
  JSON.stringify(a)===JSON.stringify(b);
export function inspectSandboxEnvelopeV496(input:SandboxEnvelopeV496):SandboxAssessmentV496 {
  const failures:string[]=[];
  const fail=(m:string)=>{if(!failures.includes(m)) failures.push(m);};
  if(!input.userId||!input.runId||!input.modelVersion||!input.contentReleaseId||!hash(input.configHash))
    fail("Identity, catalogue or model pin missing");
  if(input.expectedStepIds.length===0||new Set(input.expectedStepIds).size!==input.expectedStepIds.length||input.expectedStepIds.some(x=>!x))
    fail("Expected mission steps invalid");
  const unique=new Map<string,SandboxEventV496>();
  for(const event of input.events){
    if(!event.eventId||!event.userId||!validRevision(event.revision)||event.revision===0||
       !hash(event.payloadHash)||!hash(event.prevHash)||!hash(event.chainHash)) fail("Invalid ledger event");
    const previous=unique.get(event.eventId);
    if(previous&&!matching(previous,event)) fail("Contradictory idempotent replay");
    else unique.set(event.eventId,event);
  }
  const timeline=[...unique.values()].sort((a,b)=>a.revision-b.revision||a.eventId.localeCompare(b.eventId));
  if(new Set(timeline.map(e=>e.revision)).size!==timeline.length) fail("Duplicate per-user revision");
  const canonical=timeline.filter(e=>e.kind==="mission_answer"&&e.runId===input.runId);
  if(canonical.length!==input.expectedStepIds.length) fail("Canonical answer count mismatch");
  const expectedSet=new Set(input.expectedStepIds);
  for(let i=0;i<canonical.length;i++){
    const e=canonical[i];
    if(e.userId!==input.userId||e.runId!==input.runId||e.stepId!==input.expectedStepIds[i]||
       !expectedSet.has(e.stepId??"")||e.contentReleaseId!==input.contentReleaseId||!hash(e.presentationHash))
      fail("Mission step, owner, or immutable content mismatch");
  }
  if(timeline.some(e=>e.userId!==input.userId)) fail("Mixed player ledger");
  const before=input.before,after=input.after;
  if(before&&after){
    for(const [boundary,record] of [["before",before],["after",after]] as const){
      if(record.boundary!==boundary||record.userId!==input.userId||record.runId!==input.runId||
         record.modelVersion!==input.modelVersion||record.configHash!==input.configHash||
         record.contentReleaseId!==input.contentReleaseId||!hash(record.chainHash)||
         !validRevision(record.revision)||record.score!==null) fail("Snapshot contract mismatch");
    }
    if(after.revision<=before.revision) fail("Non-monotonic snapshot revisions");
    if(canonical[0]&& (before.revision!==canonical[0].revision-1||before.chainHash!==canonical[0].prevHash||
        before.boundaryEventId!==canonical[0].eventId)) fail("Before snapshot not attached to first answer");
    const last=canonical.at(-1);
    if(last&& (after.revision!==last.revision||after.chainHash!==last.chainHash||
        after.boundaryEventId!==last.eventId)) fail("After snapshot not attached to last answer");
    const between=timeline.filter(e=>e.revision>before.revision&&e.revision<=after.revision);
    if(between.length!==after.revision-before.revision) fail("Incomplete revision ledger");
    if(between.some(e=>e.kind!=="mission_answer"||e.runId!==input.runId)) fail("Foreign learning event interleaved");
    for(let i=0;i<between.length;i++){
      if(between[i].revision!==before.revision+i+1) fail("Missing ledger revision");
      if(i>0&&between[i].prevHash!==between[i-1].chainHash) fail("Broken event hash chain");
    }
  }
  if(input.captureOutcome==="blocked_overlap") fail("Database flagged an intervening learning event");
  if(input.captureOutcome==="envelope_consistent" && (!before||!after)) fail("Consistent outcome without both boundaries");
  // External JSON is never accepted as a DB-signed origin. This function cannot certify a real event.
  if(input.origin!=="synthetic_lab_only") fail("Unverified envelope origin");
  const status=failures.length?"blocked":!before||!after||input.captureOutcome==="pending"?"incomplete":"structurally_coherent_only";
  return {status,failures,canonicalEventCount:canonical.length,
    historicallyAttested:false,historicalDelta:null,canActivateScoring:false};
}
