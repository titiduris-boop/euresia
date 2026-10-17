export type V414PilotPolicy=Readonly<{
 vercelEnv:string|undefined;
 captureFlag:string|undefined;
 captureScope:string|undefined;
 pilotFlag:string|undefined;
 memberRole:string|null;
 invitedStatus:string|null;
 consentedAt:string|null;
}>;

/** Pure, deny-by-default proof capture gate; never a V4 official score gate. */
export function v414CaptureAllowed(input:V414PilotPolicy):boolean{
 if(input.vercelEnv!=="preview"||input.captureFlag!=="1"||input.captureScope!=="admin")
   return false;
 if(input.memberRole==="owner"||input.memberRole==="admin")return true;
 return input.pilotFlag==="1" && input.invitedStatus==="active" &&
  typeof input.consentedAt==="string" && Number.isFinite(Date.parse(input.consentedAt));
}
