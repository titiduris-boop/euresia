import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {v414CaptureAllowed} from "../lib/learning/v414-pilot-policy.ts";

let tests=0;
const base={
 vercelEnv:"preview",captureFlag:"1",captureScope:"admin",pilotFlag:"1",
 memberRole:null,invitedStatus:"active",consentedAt:"2026-10-17T21:00:00.000Z",
};
function check(name:string,allowed:boolean,override:object){
 assert.equal(v414CaptureAllowed({...base,...override}),allowed,name);tests++;
}
check("owner retains pilot access",true,{memberRole:"owner",invitedStatus:null,consentedAt:null,pilotFlag:undefined});
check("admin retains pilot access",true,{memberRole:"admin",invitedStatus:null,consentedAt:null,pilotFlag:undefined});
check("invited consenting tester is eligible",true,{});
check("non-invited player is denied",false,{invitedStatus:null});
check("invited but not consented is denied",false,{invitedStatus:"invited",consentedAt:null});
check("withdrawn consent denies capture",false,{invitedStatus:"withdrawn",consentedAt:null});
check("no enabled feature flag is denied",false,{pilotFlag:undefined});
check("production is denied even for owner",false,{vercelEnv:"production",memberRole:"owner"});
check("development is denied",false,{vercelEnv:"development"});
check("capture disabled is denied",false,{captureFlag:"0"});
check("unrecognized capture scope is denied",false,{captureScope:"all",memberRole:"owner"});
check("invalid consent timestamp denies capture",false,{consentedAt:"not-a-timestamp"});
check("incorrect admin claim denies capture",false,{memberRole:"superuser",invitedStatus:null});
const read=(path:string)=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const sql=read("supabase/migrations/20261017212015_v414_pilot_cohort_readiness.sql");
assert.match(sql,/ALTER TABLE public\.v414_pilot_invites ENABLE ROW LEVEL SECURITY/);
assert.match(sql,/REVOKE ALL ON public\.v414_pilot_invites FROM PUBLIC, anon, authenticated/);
assert.match(sql,/REVOKE ALL ON FUNCTION public\.v414_cohort_report\(\) FROM PUBLIC, anon, authenticated/);
assert.match(sql,/GRANT EXECUTE ON FUNCTION public\.v414_cohort_report\(\) TO service_role/);
assert.match(sql,/SECURITY INVOKER|LANGUAGE sql\s+STABLE\s+SET search_path TO ''/);
assert.doesNotMatch(sql,/SECURITY DEFINER/i);
const pilot=read("app/api/v414-pilot/consent/route.ts");
const invitation=read("app/api/admin/v414-pilot-invite/route.ts");
const cohort=read("app/api/admin/v414-cohort/route.ts");
const attempts=read("app/api/attempts/route.ts");
const questions=read("app/api/mission-runs/questions/route.ts");
assert.match(pilot,/v414SameOrigin\(request\)/);
assert.match(pilot,/action!=="accept"&&action!=="withdraw"/);
assert.match(pilot,/\.eq\("user_id",user\.id\)/);
assert.match(invitation,/actor\.role!=="owner"/);
assert.match(invitation,/\.eq\("username",username\)/);
assert.match(cohort,/getAdminActorV1/);
assert.match(cohort,/admin\.rpc\("v414_cohort_report"\)/);
assert.match(questions,/v414CanCapture\(admin,user\.id\)/);
assert.match(attempts,/v414CanCapture\(admin,user\.id\)/);
assert.match(attempts,/v411_presentation_id:verifiedV411PresentationId/);
assert.doesNotMatch(pilot,/\.from\("user_global_ratings"\)|\.from\("player_xp"/);
console.log("PASS V4.14: "+tests+" capture cases and private-consent/RLS static gates");
