// V4 candidate explanation builder. No score writes or user data access.
export type V4FeedbackInput={
 domainLabel:string;previousRating:number|null;nextRating:number|null;
 reliability:number;correct:number;answered:number;reviewSuggestions:readonly string[];
};
export type V4Feedback={headline:string;summary:string;delta:number|null;status:"not_estimated"|"provisional"|"improved"|"stable"|"declined";nextStep:string};
export function explainV4Progress(input:V4FeedbackInput):V4Feedback{
 const valid=Number.isFinite(input.nextRating)&&input.nextRating!==null;
 if(!valid)return {headline:"Premiers pas",summary:"Continue de découvrir ce domaine pour établir une première estimation.",delta:null,status:"not_estimated",nextStep:"Découvrir trois nouvelles connaissances"};
 const delta=input.previousRating===null?null:Math.round(((input.nextRating??0)-input.previousRating)*100)/100;
 const provisional=input.reliability<.6;
 const status=provisional?"provisional":delta===null||Math.abs(delta)<.5?"stable":delta>0?"improved":"declined";
 const summary=provisional
  ?"Ton niveau est encore une estimation : plusieurs connaissances distinctes permettront de mieux le mesurer."
  :status==="declined"?"Cette session apporte de nouveaux indices sur tes connaissances. Une révision ciblée peut t'aider à consolider tes acquis."
  :status==="improved"?"Les connaissances démontrées soutiennent une progression de ton niveau estimé."
  :"Ton niveau estimé reste stable : l'apprentissage continue, même sans variation visible du score.";
 const nextStep=input.reviewSuggestions.length
  ?"À revoir : "+input.reviewSuggestions.slice(0,2).join(" · ")
  :input.correct<input.answered?"Revoir les explications des questions manquées":"Explorer de nouvelles connaissances du domaine";
 return {headline:input.domainLabel+" · "+(provisional?"Estimation en cours":status==="improved"?"Belle progression":status==="declined"?"À consolider":"Progression régulière"),summary,delta,status,nextStep};
}
