import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {createClient} from '@supabase/supabase-js';
import {createServerClient} from '@supabase/ssr';
import {chromium} from 'playwright';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {readIsolatedEmailV1,isolatedConfirmationUrlV1} from './isolated-auth-mail-v1.mjs';
assert.equal(process.env.GITHUB_ACTIONS,'true');process.loadEnvFile('.env.local');
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,'http://127.0.0.1:54321');assert.equal(process.env.ANONYMOUS_PLAY_ENABLED,'1');
const origin='http://localhost:3000';const proofDir='.editorial-backups/anonymous-proof';mkdirSync(proofDir,{recursive:true});
const proof={commit:process.env.GITHUB_SHA,hostedDatabaseWrites:0,checks:[],status:'RUNNING',
 observationTimestampExcluded:'player_reward_state_v1.updated_at (existing reward-read synchronization; all counters and immutable events still compared exactly)'};
const check=label=>{proof.checks.push(label);console.log('PASS '+label);};
const admin=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false}});
const checked=r=>{if(r.error)throw new Error(r.error.message);return r.data;};
function sql(query){assert.match(query,/^select /i);const r=spawnSync('docker',['exec','supabase_db_culture-g-v2-e2e','psql','-U','postgres','-d','postgres','-Atq','-v','ON_ERROR_STOP=1','-c',query],{encoding:'utf8',maxBuffer:30_000_000});assert.equal(r.status,0,r.stderr);return r.stdout.trim();}
const tables=JSON.parse(sql("select jsonb_agg(tablename order by tablename) from pg_tables where schemaname='public'"));
function fingerprint(id){assert.match(id,/^[a-f0-9-]{36}$/i);const fields=tables.map(t=>{
 // The existing advance_player_reward_state_v1 RPC updates this observation
 // timestamp on every reward read. Preserve exact comparison of every counter,
 // badge/event/history field and every other table; do not disable that RPC.
 const row=t==='player_reward_state_v1'?"to_jsonb(t)-'updated_at'":"to_jsonb(t)";
 return `'${t}',(select coalesce(jsonb_agg(${row} order by ${row}::text),'[]') from public.${t} t where to_jsonb(t)::text like '%${id}%')`;
});return createHash('sha256').update(sql(`select jsonb_build_object(${fields.join(',')})`)).digest('hex');}
async function own(context){const cookies=await context.cookies();const c=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{cookies:{getAll:()=>cookies,setAll:()=>{}}});const user=checked(await c.auth.getUser()).user;assert.ok(user);return {user,client:c};}
const permanentProfile=checked(await admin.from('profiles').select('id').eq('username','CultureV2Test').single());
const oldId=permanentProfile.id;const oldBefore=fingerprint(oldId);
const anonProfile=checked(await admin.from('profiles').select('id').eq('username','AnonV2Full').single());
const anonId=anonProfile.id;const anonBefore=fingerprint(anonId);
const browser=await chromium.launch();const context=await browser.newContext({storageState:'.editorial-backups/anonymous-fixture-storage.json'});
const page=await context.newPage();page.setDefaultTimeout(30000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
let secondContext,otherBrowser;
try{
 assert.equal((await own(context)).user.id,anonId);
 await page.goto(origin+'/start');await page.waitForURL('**/jeu');assert.equal((await own(context)).user.id,anonId);
 check('Completed anonymous player returns directly to game with same UUID');
 await context.close();
 // New browser process with persisted cookie jar models a closed/reopened browser.
 otherBrowser=await chromium.launch();const resumed=await otherBrowser.newContext({storageState:'.editorial-backups/anonymous-fixture-storage.json'});
 const resumedPage=await resumed.newPage();resumedPage.setDefaultTimeout(30000);
 await resumedPage.goto(origin+'/start');await resumedPage.waitForURL('**/jeu');assert.equal((await own(resumed)).user.id,anonId);assert.equal(fingerprint(anonId),anonBefore);
 check('Browser restart restores anonymous UUID and complete V2 progression');
 await resumedPage.getByRole('button',{name:'Menu utilisateur',exact:true}).click();
 await resumedPage.getByRole('menuitem',{name:'Se déconnecter',exact:true}).click();await resumedPage.getByRole('dialog').waitFor();
 await resumedPage.getByRole('button',{name:'Continuer avec mon profil',exact:true}).click();
 assert.equal((await own(resumed)).user.id,anonId);assert.equal(fingerprint(anonId),anonBefore);
 check('Anonymous logout warns before session loss; cancel keeps same profile');
 secondContext=await browser.newContext();const second=await secondContext.newPage();second.setDefaultTimeout(30000);
 const anonCount=checked(await admin.auth.admin.listUsers()).users.filter(u=>u.is_anonymous).length;
 await second.goto(origin+'/');assert.equal(checked(await admin.auth.admin.listUsers()).users.filter(u=>u.is_anonymous).length,anonCount);
 await second.goto(origin+'/start');await second.locator('#username').fill('CultureV2Test');
 await second.getByRole('button',{name:'Commencer à jouer',exact:true}).click();await second.getByRole('alert').filter({hasText:/déjà pris/}).waitFor();
 const collidedId=(await own(secondContext)).user.id;assert.notEqual(collidedId,oldId);assert.notEqual(collidedId,anonId);
 assert.equal(fingerprint(oldId),oldBefore);check('Known pseudo never authenticates its owner; existing permanent data unchanged');
 await second.locator('#username').fill('AnonV2Second');
 await second.getByRole('button',{name:'Commencer à jouer',exact:true}).dblclick();await second.waitForURL('**/onboarding');
 assert.equal((await own(secondContext)).user.id,collidedId);
 assert.equal(checked(await admin.auth.admin.listUsers()).users.filter(u=>u.is_anonymous).length,anonCount+1);
 check('Pseudo collision retry and double click keep one anonymous identity');
 const actor=await own(secondContext);
 for(const table of ['profiles','attempts','user_knowledge_states','mission_runs','diagnostic_runs','xp_events']){
  const key=table==='profiles'?'id':'user_id';const r=await actor.client.from(table).select('*').eq(key,anonId);
  assert.equal(r.error,null);assert.deepEqual(r.data,[]);
 }
 const foreignRun=checked(await admin.from('mission_runs').select('id').eq('user_id',anonId).limit(1)).at(0);
 if(foreignRun){const response=await second.request.post(origin+'/api/mission-runs/questions',{data:{missionRunId:foreignRun.id}});assert.equal(response.status(),404);}
 for(const table of ['interaction_solutions','interaction_versions_v2']){
  const r=await actor.client.from(table).select('*').limit(1);assert.equal(r.error?.code,'42501');assert.equal(r.data,null);
 }
 check('Two anonymous accounts: RLS isolation, owned server routes and private solutions denied');
 const secondBefore=fingerprint(collidedId);
 await second.goto(origin+'/auth/login');await second.locator('#email').fill('culture-v2-e2e@example.test');await second.locator('#password').fill('Isolated-Test-2026!');
 await second.getByRole('button',{name:'Se connecter',exact:true}).click();await second.getByRole('dialog').waitFor();
 await second.getByRole('button',{name:'Continuer avec mon profil',exact:true}).click();assert.equal((await own(secondContext)).user.id,collidedId);assert.equal(fingerprint(collidedId),secondBefore);
 check('Cancelling existing-account login preserves anonymous session and history');
 await second.getByRole('button',{name:'Se connecter',exact:true}).click();await second.getByRole('dialog').waitFor();
 await second.getByRole('button',{name:'Confirmer la connexion',exact:true}).click();await second.waitForURL('**/jeu');
 assert.equal((await own(secondContext)).user.id,oldId);assert.equal(fingerprint(oldId),oldBefore);assert.equal(fingerprint(collidedId),secondBefore);
 await second.goto(origin+'/start');await second.waitForURL('**/jeu');assert.equal((await own(secondContext)).user.id,oldId);
 check('Confirmed classic login restores permanent UUID, direct entry and exact historical data without transfer');
 // Premium account confirmation must escape the old max-w-sm auth layout.
 // Exercise the authenticated route at desktop, tablet and phone widths.
 for (const viewport of [
   {width:1440,height:900},
   {width:1024,height:850},
   {width:820,height:940},
   {width:390,height:844},
 ]) {
   await resumedPage.setViewportSize(viewport);
   await resumedPage.goto(origin+'/auth/secure-profile');
   await resumedPage.locator('#secure-email').waitFor();
   const layout = await resumedPage.evaluate(() => {
     const card = document.querySelector('section[aria-labelledby="secure-title"]');
     const intro = document.querySelector('section[aria-label="Découvrir Eurésia"]');
     if (!card || !intro) return null;
     const c = card.getBoundingClientRect(), p = intro.getBoundingClientRect();
     return {
       viewport: innerWidth, scrollWidth: document.documentElement.scrollWidth,
       cardLeft:c.left,cardRight:c.right,cardWidth:c.width,
       introRight:p.right,introWidth:p.width,introVisible:getComputedStyle(intro).display !== 'none',
     };
   });
   assert.ok(layout, 'Secure-profile premium shell must render');
   assert.ok(layout.scrollWidth <= viewport.width+1, 'No horizontal overflow at '+viewport.width+'px: '+JSON.stringify(layout));
   assert.ok(layout.cardLeft>=8 && layout.cardRight<=viewport.width-8, 'Confirmation form fits viewport '+viewport.width+'px');
   if (viewport.width>=1024) {
     assert.ok(layout.introVisible && layout.introWidth>=300, 'Desktop marketing column visible and readable');
     assert.ok(layout.cardWidth>=360, 'Confirmation form not squeezed by old auth layout');
     assert.ok(layout.introRight+8<layout.cardLeft, 'Desktop grid has two distinct columns');
   } else {
     assert.equal(layout.introVisible,false,'Tablet/mobile hides marketing column');
     assert.ok(layout.cardWidth>=300, 'Tablet/mobile form readable');
   }
   if (viewport.width===1440) await resumedPage.screenshot({path:proofDir+'/secure-profile-desktop.png',fullPage:true});
   if (viewport.width===390) await resumedPage.screenshot({path:proofDir+'/secure-profile-mobile.png',fullPage:true});
 }
 check('Email-security premium layout: desktop, breakpoint, tablet, mobile; no clipped form');
 await resumedPage.setViewportSize({width:1440,height:900});
 await resumedPage.locator('#secure-email').fill('culture-v2-e2e@example.test');
 await resumedPage.getByRole('button',{name:'Recevoir mon code',exact:true}).click();await resumedPage.getByRole('alert').filter({hasText:/déjà liée/}).waitFor();
 assert.equal((await own(resumed)).user.id,anonId);assert.equal(fingerprint(oldId),oldBefore);assert.equal(fingerprint(anonId),anonBefore);
 check('Existing email conflict does not merge, overwrite or change either UUID');
 const freeEmail='anonymous-converted@example.test';await resumedPage.locator('#secure-email').fill(freeEmail);
 await resumedPage.getByRole('button',{name:'Recevoir mon code',exact:true}).click();await resumedPage.locator('#email-code').waitFor();
 assert.equal((await own(resumed)).user.id,anonId);assert.ok((await own(resumed)).user.is_anonymous);
 const mail=await readIsolatedEmailV1(freeEmail,b=>/Code Eurésia/.test(b));const code=mail.replace(/<[^>]+>/g,'').match(/Code Eurésia\s*:\s*(\d{6})/)?.[1];assert.ok(code,'Real delivered OTP required');
 await resumedPage.reload();await resumedPage.locator('#email-code').waitFor();
 await resumedPage.locator('#email-code').fill(code);await resumedPage.getByRole('button',{name:'Vérifier mon e-mail',exact:true}).click();
 await resumedPage.getByRole('heading',{name:/Ta progression est sécurisée/}).waitFor();
 const converted=await own(resumed);assert.equal(converted.user.id,anonId);assert.equal(converted.user.is_anonymous,false);assert.ok(converted.user.email_confirmed_at);
 assert.equal(fingerprint(anonId),anonBefore);assert.equal(fingerprint(oldId),oldBefore);
 check('Delivered email OTP converts same anonymous UUID, preserves all V2/social/reward history and survives interruption');
 const newContext=await browser.newContext();const newPage=await newContext.newPage();newPage.setDefaultTimeout(30000);
 await newPage.goto(origin+'/auth/email-login');await newPage.locator('#email').fill(freeEmail);
 await newPage.getByRole('button',{name:'Recevoir un lien de connexion',exact:true}).click();await newPage.getByRole('status').filter({hasText:/lien de connexion/}).waitFor();
 const magic=await readIsolatedEmailV1(freeEmail,b=>b.includes('/auth/v1/verify')&&b.includes('type=magiclink'));
 await newPage.goto(isolatedConfirmationUrlV1(magic));await newPage.waitForURL('**/jeu');
 assert.equal((await own(newContext)).user.id,anonId);assert.equal(fingerprint(anonId),anonBefore);
 check('Second browser passwordless reconnect returns exact converted UUID and full progression');
 for(let n=0;;n++){try{if((await fetch('http://localhost:3001')).ok)break;}catch{}if(n>60)throw Error('Disabled-mode server unavailable');await delay(200);}
 const disabled=await browser.newContext();const disabledPage=await disabled.newPage();disabledPage.setDefaultTimeout(30000);
 await disabledPage.goto('http://localhost:3001/start');await disabledPage.waitForURL('**/auth/login');
 await disabledPage.locator('#email').fill('culture-v2-e2e@example.test');await disabledPage.locator('#password').fill('Isolated-Test-2026!');
 await disabledPage.getByRole('button',{name:'Se connecter',exact:true}).click();await disabledPage.waitForURL('**/jeu');
 assert.equal((await own(disabled)).user.id,oldId);assert.equal(fingerprint(oldId),oldBefore);
 check('Anonymous mode disabled: existing email/password login remains operational');
 await resumedPage.setViewportSize({width:390,height:844});await resumedPage.goto(origin+'/jeu/profil');
 assert.ok(await resumedPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.equal(await resumedPage.getByText('Garde ta progression, même si tu changes d’appareil',{exact:true}).count(),0);
 await resumedPage.screenshot({path:proofDir+'/converted-mobile.png',fullPage:true});check('Converted profile hides anonymous prompt; mobile has no overflow');
 assert.deepEqual(errors,[]);proof.status='PASS';proof.permanentHistoricalDataUnchanged=true;proof.anonymousConversionHistoricalDataUnchanged=true;
}catch(e){proof.status='FAIL';proof.failure=e.message;throw e;}
finally{writeFileSync(proofDir+'/result.json',JSON.stringify(proof,null,2)+'\n');await browser.close();await otherBrowser?.close();}
