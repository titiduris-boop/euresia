import type {PlayerProgressionV1} from "@/lib/progression/player-progression-model-v1";
import type {VerifiedV415} from "./v415-official-rating-loader";

/**
 * V4.15 is the sole PRESENTED Knowledge Rating when enabled.
 * XP, streaks, missions, badges and V0.1 persisted history are untouched.
 *
 * A partial C4 mean (fewer than seven domains) MUST SAY it is partial.
 * Missing/invalid evidence shows no rating: never convert V0 scores or
 * invent a 500/1000 baseline for players with no verified V4 missions.
 */
export function presentOfficialV415(
 previous:PlayerProgressionV1,
 verified:VerifiedV415|null,
 state:"ready"|"unavailable"="ready",
):PlayerProgressionV1{
 const domains=verified?.domains??[];
 const candidates=new Map(domains.map(domain=>[domain.domainId,domain]));
 const noHistory={
  snapshots:[],
  hasMore:false,
  initialDiagnostic:null,
 } as const;
 const globalRating=verified?.global?.masteryScore??null;
 const complete=verified?.global?.domainCount===7;
 const fullyEstablished=complete && domains.every(d=>d.status==="established");
 const globalProductStatus=state==="unavailable"
  ?"V4 · estimation momentanément indisponible"
  :globalRating===null
   ?"V4 · effectue une nouvelle mission pour obtenir ton score"
   :complete
     ?(fullyEstablished?"V4 · niveau établi":"V4 · estimation provisoire (7/7 domaines)")
     :`V4 · score partiel (${verified!.global!.domainCount}/7 domaines)`;
 const globalStatus=globalRating===null?null:fullyEstablished?"established" as const:"initial_estimate" as const;
 return {
  ...previous,
  knowledgeRating:{
   rating:state==="unavailable"?null:globalRating,
   estimateStatus:state==="unavailable"?null:globalStatus,
   evidenceCount:state==="unavailable"?0:verified?.eventsScored??0,
   productStatus:globalProductStatus,
   isEstablished:state==="ready"&&Boolean(fullyEstablished),
   history:{...noHistory,snapshots:[]},
   evolution:{currentRating:state==="unavailable"?null:globalRating,
    previousRating:null,deltaFromPrevious:null,deltaFromInitialDiagnostic:null},
  },
  domains:previous.domains.map(d=>{
   const next=state==="ready"?candidates.get(d.domainId):undefined;
   const rating=next?.masteryScore??null;
   const established=next?.status==="established";
   return {
    ...d,
    rating,
    estimateStatus:rating===null?null:established?"established" as const:"initial_estimate" as const,
    evidenceCount:next?.scoredAnswers??0,
    productStatus:state==="unavailable"
      ?"V4 · estimation momentanément indisponible"
      :rating===null?"V4 · à découvrir"
        :established?"V4 · niveau établi":`V4 · provisoire (${next!.distinctKnowledge} connaissance${next!.distinctKnowledge>1?"s":""})`,
    isEstablished:Boolean(established),
    history:{...noHistory,snapshots:[]},
    evolution:{currentRating:rating,previousRating:null,
      deltaFromPrevious:null,deltaFromInitialDiagnostic:null},
   };
  }),
 };
}
