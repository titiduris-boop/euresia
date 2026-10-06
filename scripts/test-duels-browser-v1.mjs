// Real Next routes/actions/components + disposable PostgreSQL; local cookie auth fixture only.
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, cpSync, writeFileSync, readFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { execFile, spawn, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.argv[2]||'playwright');
const exec=promisify(execFile),root=resolve('.'),dir=mkdtempSync(join(tmpdir(),'euresia-duels-browser-')),name=`cpg-duels-browser-${process.pid}`,port=3107;
const sql=async query=>(await exec('docker',['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-Atq','-c',query],{maxBuffer:8*1024*1024})).stdout.trim();
const copy=path=>{mkdirSync(join(dir,path,'..'),{recursive:true});cpSync(join(root,path),join(dir,path),{recursive:true});};
const write=(path,text)=>{mkdirSync(join(dir,path,'..'),{recursive:true});writeFileSync(join(dir,path),text);};
let server,browser;
try {
 await exec('docker',['run','--detach','--rm','--name',name,'--network','none','-e','POSTGRES_HOST_AUTH_METHOD=trust','-v',`${root}:/workspace:ro`,'postgres:17']);
 for(let n=0;n<100;n++){if(spawnSync('docker',['exec',name,'pg_isready','-h','127.0.0.1','-U','postgres']).status===0)break;await new Promise(r=>setTimeout(r,100));}
 await exec('docker',['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/scripts/test-duels-v1.sql','-f','/workspace/supabase/migrations/20261005190000_duel_question_timer_v1.sql']);
 // All formats, long prompt/options, 20-character public username. Learning tripwires remain active.
 await sql(`update profiles set username='LongUsername12345678' where id=test_uuid(2);
 update interactions i set prompt=i.prompt||repeat(' Une question longue pour vérifier la lecture.',12),interaction_type=case when d.sort_order in (1,4,7) then 'short_answer' when d.sort_order in (2,5) then 'true_false' else 'qcm' end from knowledge_nodes n join chapters c on c.id=n.chapter_id join themes t on t.id=c.theme_id join domains d on d.id=t.domain_id where i.knowledge_node_id=n.id;
 update interaction_solutions s set solution_payload=case i.interaction_type when 'short_answer' then '{"accepted_answers":["Paris"]}'::jsonb when 'true_false' then '{"value":true}'::jsonb else '{"correct_option_id":"a"}'::jsonb end from interactions i where s.interaction_id=i.id;
 update interactions set public_payload='{"options":[{"id":"a","label":"Alpha avec une option longue pour vérifier les petits écrans et la lecture sans débordement horizontal"},{"id":"b","label":"Beta"}]}' where interaction_type='qcm';`);
 const tables=['attempts','user_knowledge_states','xp_events','streak_events','user_streaks','league_point_events','league_memberships','league_groups','league_seasons','user_global_ratings','user_domain_ratings','user_rating_history'];
 const snapshot=async()=>{const out={};for(const t of tables)out[t]=await sql(`select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]') from ${t} t`);return out;};
 const before=await snapshot();
 for(const path of ['components/ui','components/brand','components/friends','components/duels','components/product-navigation-v1.tsx','app/protected/friends','app/protected/duels','app/protected/layout.tsx','app/globals.css','lib/social','lib/learning/answer-validation-v1.ts','lib/utils.ts','tailwind.config.ts','postcss.config.mjs','public/brand'])copy(path);
 symlinkSync(join(root,'node_modules'),join(dir,'node_modules'),'dir');
 write('package.json',JSON.stringify({private:true}));
 write('tsconfig.json',JSON.stringify({compilerOptions:{target:'ES2017',lib:['dom','esnext'],strict:true,esModuleInterop:true,module:'esnext',moduleResolution:'bundler',jsx:'react-jsx',resolveJsonModule:true,paths:{'@/*':['./*']},plugins:[{name:'next'}]},include:['**/*.ts','**/*.tsx','.next/types/**/*.ts'],exclude:['node_modules']}));
 write('next.config.mjs',`export default {images:{unoptimized:true},devIndicators:false,allowedDevOrigins:['127.0.0.1'],agentRules:false};`);
 write('app/layout.tsx','import "./globals.css";export default function Layout({children}:{children:React.ReactNode}){return <html lang="fr" className="dark"><body>{children}</body></html>}');
 write('lib/progression/require-player-entry-v1.ts','export async function requirePlayerEntryV1(){}');
 write('lib/auth/request-user-v1.ts',`import {cookies} from 'next/headers';export async function getRequestUserV1(){const actor=(await cookies()).get('fixture-actor')?.value;return {data:{user:actor?{id:'00000000-0000-0000-0000-'+actor.padStart(12,'0')}:null},error:null}}`);
 write('components/navigation/sidebar-player-summary-v1.tsx','export function SidebarPlayerSummaryV1(){return <p>Profil</p>}export function SidebarPlayerSummarySkeletonV1(){return <p>Chargement…</p>}');
 write('components/app-user-menu.tsx','export function AppUserMenu(){return null}');write('components/theme-switcher.tsx','export function ThemeSwitcher(){return null}');
 write('lib/supabase/admin.ts',`import 'server-only';import {execFile} from 'node:child_process';import {promisify} from 'node:util';const exec=promisify(execFile);const lit=(s:string)=>"convert_from(decode('"+Buffer.from(s).toString('hex')+"','hex'),'UTF8')";export function createAdminClient(){return {rpc:async(name:string,args:Record<string,unknown>)=>{try{if(!/^[a-z_]+_v1$/.test(name))throw Error();const params=Object.entries(args).map(([k,v])=>{if(!/^p_[a-z_]+$/.test(k))throw Error();return k+'=>'+(v===null?'null':typeof v==='object'?lit(JSON.stringify(v))+'::jsonb':typeof v==='string'?lit(v)+(k.endsWith('_id')?'::uuid':''):String(v))}).join(',');const {stdout}=await exec('docker',['exec','${name}','psql','-U','postgres','-v','ON_ERROR_STOP=1','-Atq','-c','set role service_role;select public.'+name+'('+params+')'],{maxBuffer:8*1024*1024});const text=stdout.trim();let data;try{data=JSON.parse(text)}catch{data=text}return {data,error:null}}catch{return {data:null,error:{message:'Fixture unavailable'}}}}}}`);
 const log=join(dir,'server.log'),{openSync}=await import('node:fs');
 server=spawn(process.execPath,[join(root,'node_modules/next/dist/bin/next'),'dev','--webpack','-p',String(port)],{cwd:dir,stdio:['ignore',openSync(log,'a'),openSync(log,'a')],env:{...process.env,NEXT_TELEMETRY_DISABLED:'1'}});
 for(let n=0;n<180;n++){try{const r=await fetch(`http://127.0.0.1:${port}/protected/duels`);if(r.ok)break;}catch{}if(n===179)throw Error(readFileSync(log,'utf8'));await new Promise(r=>setTimeout(r,500));}
 // Warm detail and Friends compilation without presenting any actual question.
 await fetch(`http://127.0.0.1:${port}/protected/duels/10000000-0000-0000-0000-000000000099`,{headers:{cookie:'fixture-actor=1'}});
 await fetch(`http://127.0.0.1:${port}/protected/friends`,{headers:{cookie:'fixture-actor=1'}});
 browser=await chromium.launch({headless:true});
 const context=async(actor,width)=>{const c=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});await c.addCookies([{name:'fixture-actor',value:String(actor),url:`http://127.0.0.1:${port}`}]);return c;};
 const aCtx=await context(1,390),bCtx=await context(2,390),a=await aCtx.newPage(),b=await bCtx.newPage();
 const base=`http://127.0.0.1:${port}`;
 const browserErrors=[];for(const p of [a,b]) { p.on('pageerror',error=>{browserErrors.push(error.message);console.error('Browser error:',error.message)}); p.on('requestfailed',request=>console.error('Request failed:',request.url(),request.failure()?.errorText)); }
 const leakage=[],privacyChecks=[];for(const p of [a,b])p.on('response',response=>{if(response.url().includes('/protected/')&&['text/html','text/x-component'].some(type=>response.headers()['content-type']?.includes(type))){privacyChecks.push((async()=>{try{const text=await response.text();if(/PRIVATE_SOLUTION|PRIVATE_EXPLANATION|PRIVATE_OPTION|PRIVATE_PUBLIC/.test(text)){
   // A Flight patch of the completed correction can omit an already cached result heading.
   // Classify by the authoritative status, rather than by presence of a heading in the patch.
   const responseDuel=new URL(response.url()).pathname.split('/').at(-1);
   const completed=/^[0-9a-f-]{36}$/.test(responseDuel)&&await sql(`select status from duels where id='${responseDuel}'`)==='completed';
   if(!completed)leakage.push(response.url());
 }}catch{}})());}});
 await a.goto(base+'/protected/friends');await a.getByRole('button',{name:'Défier LongUsername12345678',exact:true}).dblclick();try{await a.waitForURL('**/protected/duels?created=1')}catch(error){console.error(await a.locator('main').innerText());await a.screenshot({path:join(dir,'failure.png'),fullPage:true});throw error;}
 assert.equal(await sql("select count(*) from duels"),'1');assert.equal(await sql('select count(*) from duel_question_presentations'),'0');
 await b.goto(base+'/protected/duels');await b.getByRole('button',{name:'Accepter',exact:true}).click();await b.waitForURL('**/protected/duels/*');
 const id=await sql('select id from duels');
 // B can leave with a timer running; A has an independent deadline.
 await b.goto(base+'/protected/duels');
 await a.bringToFront();await a.goto(base+`/protected/duels/${id}`);await a.getByText('Question 1 / 10').waitFor();
 const q1=await sql(`select duel_question_id from duel_question_presentations where duel_id='${id}' and user_id=test_uuid(1)`);
 const expiry=await sql(`select expires_at from duel_question_presentations where duel_question_id='${q1}' and user_id=test_uuid(1)`);
 await a.waitForTimeout(2000);await a.reload();await a.getByText('Question 1 / 10').waitFor();assert.equal(await sql(`select expires_at from duel_question_presentations where duel_question_id='${q1}' and user_id=test_uuid(1)`),expiry);
 const secondTab=await aCtx.newPage();await secondTab.goto(base+`/protected/duels/${id}`);assert.equal(await sql(`select expires_at from duel_question_presentations where duel_question_id='${q1}' and user_id=test_uuid(1)`),expiry);await secondTab.close();
 async function respond(page,keyboard=false){if(await page.locator('#duel-answer').count())await page.locator('#duel-answer').fill('Paris');else if(await page.getByLabel('Vrai',{exact:true}).count())await page.getByLabel('Vrai',{exact:true}).check();else await page.getByRole('radio').first().check();if(keyboard){if(await page.getByRole('radio').count()){const radio=page.getByRole('radio').first();await radio.focus();await radio.press('ArrowRight');await page.getByRole('radio').last().press('ArrowLeft');assert.equal(await radio.isChecked(),true);}await page.getByRole('button',{name:'Valider',exact:true}).focus();await page.keyboard.press('Enter');}else await page.getByRole('button',{name:'Valider',exact:true}).click();}
 const formats=new Set();const captureFormat=async page=>formats.add(await page.locator('#duel-answer').count()?'short_answer':await page.getByLabel('Vrai',{exact:true}).count()?'true_false':'qcm');await captureFormat(a);
 await respond(a,true);await a.getByText('Question 2 / 10').waitFor();await captureFormat(a);
 // Deadline, actual UI timeout, next question, no browser correction.
 await a.getByText('Temps écoulé',{exact:true}).waitFor({timeout:15000});await a.getByText('Question 3 / 10').waitFor();
 assert.doesNotMatch(await a.content(),/PRIVATE_SOLUTION|PRIVATE_EXPLANATION|solution_payload_snapshot|is_correct|accepted_answers|correct_option_id/);
 // Real responsive pages + Plus and all gameplay formats, same canonical deadline.
 for(const width of [390,768,1280]){
  await a.setViewportSize({width,height:900});await a.waitForTimeout(100);await a.getByRole('button',{name:'Valider',exact:true}).scrollIntoViewIfNeeded();
  assert.equal(await a.evaluate(()=>document.documentElement.scrollWidth),width);
  assert.equal(await a.locator('nav[aria-label="Navigation produit"]').isVisible(),width>=1024);
  const ct=await a.getByRole('button',{name:'Valider',exact:true}).boundingBox();assert.ok(ct.height>=44);const timerBox=await a.locator('.duel-timer').boundingBox();assert.ok(timerBox.y>=0&&timerBox.y+timerBox.height<=900,'Timer stays visible while answering a long prompt');
  await a.screenshot({path:join(dir,`gameplay-${width}.png`),fullPage:true});
 }
 for(let n=3;n<=10;n++){await a.getByText(`Question ${n} / 10`).waitFor();await captureFormat(a);await respond(a);}
 await a.getByRole('heading',{name:'Tu as terminé !'}).waitFor();assert.equal(await a.evaluate(()=>document.activeElement.textContent),'Tu as terminé !');assert.doesNotMatch(await a.content(),/PRIVATE_SOLUTION|PRIVATE_EXPLANATION|correct_option_id|accepted_answers/);
 await b.bringToFront();await b.goto(base+`/protected/duels/${id}`);
 for(let n=2;n<=10;n++){await b.getByText(`Question ${n} / 10`).waitFor();await respond(b);}
 await b.getByRole('heading',{name:'Duel terminé'}).waitFor();await a.reload();await a.getByRole('heading',{name:'Duel terminé'}).waitFor();
 await a.getByText('Voir les réponses',{exact:true}).click();assert.ok((await a.getByText('Ta réponse : Temps écoulé').count())>=1);
 const scores=JSON.parse(await sql(`select jsonb_build_array(count(*) filter(where user_id=test_uuid(1) and is_correct),count(*) filter(where user_id=test_uuid(2) and is_correct)) from duel_answers where duel_id='${id}'`));
 assert.ok(scores[0]>0 && scores[1]>0);assert.equal(await sql(`select bool_and(case when answer_payload ? 'timeout' then not is_correct else is_correct end) from duel_answers where duel_id='${id}'`),'t');
 const outcome=scores[0]===scores[1]?'Égalité':scores[0]>scores[1]?'Victoire':'Défaite';await a.getByText(outcome,{exact:true}).waitFor();
 for(const score of scores)assert.ok((await a.getByText(`${score} / 10`,{exact:true}).count())>=1);
 for(const width of [390,768,1280]){
  await a.setViewportSize({width,height:900});assert.equal(await a.evaluate(()=>document.documentElement.scrollWidth),width);await a.screenshot({path:join(dir,`result-${width}.png`),fullPage:true});
  await a.goto(base+'/protected/duels');await a.getByRole('button',{name:'Terminés',exact:true}).click();await a.getByText(`${scores[0]}–${scores[1]} · ${outcome}`).waitFor();assert.equal(await a.evaluate(()=>document.documentElement.scrollWidth),width);
  if(width<1024){await a.getByRole('button',{name:'Plus de destinations'}).click();await a.getByRole('menuitem',{name:'Duels'}).waitFor();await a.keyboard.press('Escape');}
  await a.screenshot({path:join(dir,`list-${width}.png`),fullPage:true});
 }
 // Authenticated non-participant sees the same unavailable state as an unknown duel.
 const cCtx=await context(3,390),c=await cCtx.newPage();await c.goto(base+`/protected/duels/${id}`);await c.getByRole('heading',{name:'Ce duel n’est plus disponible.'}).waitFor();
 assert.doesNotMatch(await c.locator('main').innerText(),/Player_1|LongUsername|9 \/ 10/);
 // With JavaScript disabled, inspect the streamed question payload (Suspense swap scripts do not run).
 // No timeout callback can run; the HTTP reload alone consumes expiry.
 const pausedId=JSON.parse(await sql("select create_duel_v1(test_uuid(4),'Player_5')")).duelId;
 await sql(`select accept_duel_v1(test_uuid(5),'${pausedId}')`);
 const noJs=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:900}});await noJs.addCookies([{name:'fixture-actor',value:'5',url:base}]);const paused=await noJs.newPage();
 await paused.goto(base+`/protected/duels/${pausedId}`);assert.match(await paused.locator('.duel-focus').innerText(),/Question 1 \/ 10/);
 await paused.waitForTimeout(10100);await paused.reload();assert.match(await paused.locator('.duel-focus').innerText(),/Question 2 \/ 10/);
 assert.equal(await sql(`select count(*)=1 and bool_and(not is_correct and answer_payload='{"timeout":true}'::jsonb) from duel_answers where duel_id='${pausedId}' and user_id=test_uuid(5)`),'t');
 // Next Back/Forward cache must reconcile even when its old question payload is reused.
 const liveCtx=await context(4,390),live=await liveCtx.newPage();await live.goto(base+`/protected/duels/${pausedId}`);await live.getByText('Question 1 / 10').waitFor();
 const cachedExpiry=await sql(`select expires_at from duel_question_presentations where duel_id='${pausedId}' and user_id=test_uuid(4)`);
 await live.getByRole('link',{name:'Retour aux duels',exact:true}).click();await live.waitForURL('**/protected/duels');await live.waitForTimeout(10100);await live.goBack();await live.getByText('Question 2 / 10').waitFor();
 assert.equal(await sql(`select expires_at from duel_question_presentations where duel_id='${pausedId}' and user_id=test_uuid(4) order by presented_at limit 1`),cachedExpiry);
 // An inactive tab does not silently request/start the following questions.
 await live.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'hidden'});document.dispatchEvent(new Event('visibilitychange'));});
 await live.waitForTimeout(10100);
 assert.equal(await sql(`select count(*) from duel_answers where duel_id='${pausedId}' and user_id=test_uuid(4)`),'1');
 assert.equal(await sql(`select count(*) from duel_question_presentations where duel_id='${pausedId}' and user_id=test_uuid(4)`),'2');
 await live.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'visible'});document.dispatchEvent(new Event('visibilitychange'));});await live.getByText('Question 3 / 10').waitFor();
 assert.equal(await sql(`select count(*) from duel_answers where duel_id='${pausedId}' and user_id=test_uuid(4)`),'2');
 await Promise.all(privacyChecks);assert.deepEqual(await snapshot(),before);assert.deepEqual(leakage,[]);assert.deepEqual(browserErrors,[]);assert.deepEqual([...formats].sort(),['qcm','short_answer','true_false']);
 console.log(`PASS Chromium A/B Friends→challenge→accept→normal answer→refresh/second tab→actual timeout→10 answers→waiting→${scores[0]}–${scores[1]} ${outcome}→own correction→history; 390/768/1280 no overflow, mobile focus hides nav, desktop sidebar, Plus, all formats, actual HTML/action privacy, authenticated non-participant, JavaScript disabled expiry/reload and cached Back/Forward expiry, hidden tab resumes without unseen questions, native keyboard answer, zero learning mutations. Artifacts: ${dir}`);
}finally{await browser?.close();server?.kill('SIGTERM');await exec('docker',['stop',name]).catch(()=>{});}
