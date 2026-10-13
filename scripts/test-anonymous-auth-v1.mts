import assert from 'node:assert/strict';
import {beginAnonymousV1,attachAnonymousEmailV1,verifyAnonymousEmailV1,anonymousSwitchV1} from '../lib/auth/anonymous-operations-v1.ts';
import {submitAuthV1,startGoogleV1} from '../lib/auth/auth-operations-v1.ts';
import {anonymousCallbackInterceptionV1} from '../lib/auth/anonymous-callback-v1.ts';
import type {SupabaseClient,User} from '@supabase/supabase-js';
let user: Partial<User>|null=null, network=false, conflict=false, verified=false, creations=0;
const calls:string[]=[];
const missing={name:'AuthSessionMissingError'};
const auth={getUser:async()=>({data:{user},error:network?{name:'AuthRetryableFetchError'}:user?null:missing}),
 signInAnonymously:async()=>{calls.push('anonymous');creations++;user={id:'anonymous-a',is_anonymous:true};return{data:{user,session:{}},error:null};},
 updateUser:async(payload:{email?:string})=>{calls.push('update');assert.ok(payload.email);if(!conflict)user={...user,new_email:payload.email};return {data:{user},error:conflict?{code:'email_exists'}:null};},
 setSession:async()=>{calls.push('session');user={...user,is_anonymous:false,email:'free@example.test',email_confirmed_at:'2026-10-13T00:00:00Z'};return{data:{user},error:null};},
 signInWithPassword:async()=>{calls.push('password');user={id:'permanent-old',is_anonymous:false};return{data:{user},error:null};},
 signInWithOtp:async(payload:unknown)=>{calls.push('magic');assert.deepEqual(payload,{email:'free@example.test',options:{shouldCreateUser:false,emailRedirectTo:'https://euresia.example/auth/callback?next=%2Fjeu'}});return{data:{},error:null};},
 signInWithOAuth:async()=>{calls.push('google');return{data:{},error:null};},
 signUp:async()=>{throw Error('Unexpected second account');}, signOut:async()=>{throw Error('Unexpected session replacement');}
} as unknown as SupabaseClient['auth'];
let wrongIdentity=false;
const verifier={verifyOtp:async(payload:unknown)=>{calls.push('verify');assert.equal((payload as {email:string}).email,'free@example.test');assert.equal((payload as {type:string}).type,'email_change');assert.match((payload as {token:string}).token,/^\d{6,8}$/);
 return{data:{user:wrongIdentity?{...user,id:'other-account'}:verified?{...user,is_anonymous:false,email:'free@example.test',email_confirmed_at:'2026-10-13T00:00:00Z'}:user,
 session:{access_token:'test-only-access',refresh_token:'test-only-refresh'}},error:null};}} as unknown as SupabaseClient['auth'];
assert.ok((await beginAnonymousV1(auth,'admin',true)).error);assert.equal(creations,0);
assert.ok((await beginAnonymousV1(auth,'Valid_1',false)).error);assert.equal(creations,0);
network=true;assert.ok((await beginAnonymousV1(auth,'Valid_1',true)).error);assert.equal(creations,0);network=false;
assert.equal((await beginAnonymousV1(auth,'Valid_1',true)).userId,'anonymous-a');assert.equal(creations,1);
for(let i=0;i<5;i++)assert.equal((await beginAnonymousV1(auth,'Valid_2',true)).userId,'anonymous-a');assert.equal(creations,1);
assert.equal((await beginAnonymousV1(auth,'Valid_2',false)).userId,'anonymous-a');
user={id:'permanent-old',is_anonymous:false};assert.equal((await beginAnonymousV1(auth,'Valid_3',true)).userId,'permanent-old');assert.equal(creations,1);
assert.ok((await attachAnonymousEmailV1(auth,'free@example.test')).error);assert.ok(!calls.includes('update'));
user={id:'anonymous-a',is_anonymous:true};const input={email:'old@example.test',password:'password-123',confirmation:'password-123',origin:'https://euresia.example'};
const interception=await anonymousCallbackInterceptionV1(auth,new URL('https://euresia.example/auth/callback?code=owned-one-time-code&next=https://evil.example'),false);
assert.equal(interception?.pathname,'/auth/confirm-switch');assert.equal(interception?.searchParams.get('next'),'/jeu');assert.equal(user.id,'anonymous-a');
assert.equal((await submitAuthV1(auth,'login',input)).confirmationRequired,'anonymous-a');assert.ok(!calls.includes('password'));
assert.equal((await submitAuthV1(auth,'login',{...input,confirmedAnonymousId:'other-identity'})).confirmationRequired,'anonymous-a');
assert.ok(await startGoogleV1(auth,input.origin));assert.ok(!calls.includes('google'));
// Cancelling performs no authentication call. Confirming switches identity only;
// neither operation exposes a transfer of score/profile data.
assert.equal(user.id,'anonymous-a');assert.equal(await anonymousSwitchV1(auth),'anonymous-a');
assert.equal((await submitAuthV1(auth,'login',{...input,confirmedAnonymousId:'anonymous-a'})).destination,'/auth/continue');assert.equal(user.id,'permanent-old');
user={id:'anonymous-b',is_anonymous:true};conflict=true;
assert.equal((await attachAnonymousEmailV1(auth,'old@example.test')).emailConflict,true);assert.equal(user.id,'anonymous-b');conflict=false;
const association=await attachAnonymousEmailV1(auth,'free@example.test');assert.equal(association.pending,true);assert.equal(association.userId,'anonymous-b');assert.equal(user.is_anonymous,true);
assert.ok((await verifyAnonymousEmailV1(auth,'free@example.test','123456','wrong-id',verifier)).error);assert.ok(!calls.includes('verify'));
assert.ok((await verifyAnonymousEmailV1(auth,'free@example.test','bad','anonymous-b',verifier)).error);
assert.ok((await verifyAnonymousEmailV1(auth,'free@example.test','123456','anonymous-b',verifier)).error,'Not secured before Auth confirms permanent identity');
wrongIdentity=true;verified=true;assert.ok((await verifyAnonymousEmailV1(auth,'free@example.test','123456','anonymous-b',verifier)).error);assert.equal(user.id,'anonymous-b');assert.ok(!calls.includes('session'));
wrongIdentity=false;assert.equal((await verifyAnonymousEmailV1(auth,'free@example.test','12345678','anonymous-b',verifier)).verified,true);assert.equal(user.id,'anonymous-b');
assert.equal((await submitAuthV1(auth,'magic',{...input,email:'free@example.test'})).sent,true);assert.equal(creations,1);
assert.equal(await anonymousCallbackInterceptionV1(auth,new URL('https://euresia.example/auth/callback?code=existing'),false),null);
console.log('Anonymous Auth V1 PASS: reuse permanent/anonymous UUIDs, disabled mode, network failure, repeated attempts, confirmed switches, no signUp/signOut, email collision, verified same-UUID conversion and passwordless reconnect without account creation');
