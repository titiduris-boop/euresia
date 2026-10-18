/**
 * V4.15 explicit release switch; preview is allowed ONLY for tested branch
 * environment variables, production for the owner-approved deployment.
 * No hidden V0->V4 conversion, no automatic calibration claims.
 */
export function v415OfficialScoringEnabled(input:{
  vercelEnv:string|undefined;setting:string|undefined;
}):boolean{
 return input.setting==="1" &&
   (input.vercelEnv==="production"||input.vercelEnv==="preview");
}
