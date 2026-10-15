import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { createClient } from '@supabase/supabase-js';
import { spawnSync } from 'node:child_process';

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Isolated GitHub runner required');
process.loadEnvFile('.env.local');
assert.equal(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname, '127.0.0.1');
assert.equal(process.env.CONTENT_VERSIONING_V2, '1');
const origin = process.env.CONTENT_E2E_ORIGIN ?? 'http://localhost:3000';
assert.ok(['http://localhost:3000', 'http://localhost:3002'].includes(origin));
const proofDir = '.editorial-backups/e2e-proof'; mkdirSync(proofDir, { recursive: true });
const proof = { commit: process.env.GITHUB_SHA, hostedDatabaseWrites: 0, checks: [], status: 'RUNNING' };
const check = name => { proof.checks.push(name); console.log(`PASS ${name}`); };
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY,
  { auth: { persistSession: false } });
const checked = result => { if (result.error) throw result.error; return result.data; };
const contentRelease=process.env.CULTURE_G_V3_E2E==='1'
  ? checked(await admin.from('content_activation_v2').select('release_id').single()).release_id : 'e2e-v2';
if(process.env.CULTURE_G_V3_E2E==='1'){
  assert.equal(process.env.CONTENT_CATALOG_V3,'1');assert.match(contentRelease,/^culture-g-v3-browser-/);
}
const uuidLiteral = value => {
  assert.match(value, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  return `'${value}'`;
};
function readIsolatedSql(query) {
  assert.match(query, /^select /i);
  const result = spawnSync('docker', ['exec', 'supabase_db_culture-g-v2-e2e', 'psql', '-U', 'postgres',
    '-d', 'postgres', '-Atq', '-v', 'ON_ERROR_STOP=1', '-c', query], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); return result.stdout.trim();
}
async function waitForData(read, predicate) {
  for (let n = 0; n < 100; n++) { const data = await read(); if (predicate(data)) return data; await delay(100); }
  throw new Error('Expected isolated database state unavailable');
}
async function acknowledgeRewards(targetPage) {
  const response = await targetPage.request.get(origin + '/api/rewards/pending');
  assert.ok(response.ok(), 'Reward state available');
  const { events } = await response.json();
  for (const event of events) {
    const dialog = targetPage.getByRole('dialog'); await dialog.waitFor();
    const title = await dialog.locator('#reward-title').innerText();
    const acknowledged = targetPage.waitForResponse(r => r.url().endsWith('/api/rewards/acknowledge') && r.request().method() === 'POST');
    await dialog.getByRole('button', { name: 'Continuer', exact: true }).click();
    assert.ok((await acknowledged).ok());
    await targetPage.waitForFunction(previous => document.querySelector('dialog[open] #reward-title')?.textContent !== previous, title);
    if (event.type === 'badge_unlock') check(`Browser badge celebration: ${event.badgeKey}`);
  }
  return events;
}
for (let i = 0; ; i++) {
  try { if ((await fetch(origin)).ok) break; } catch { /* startup */ }
  if (i > 120) throw new Error('Next server did not start'); await delay(1000);
}
const browser = await chromium.launch(); const context = await browser.newContext();
const page = await context.newPage(); page.setDefaultTimeout(30_000);
const errors = []; page.on('pageerror', e => errors.push(e.message));
const navigationResponses = [];
page.on('response', response => {
  const url = new URL(response.url());
  if (url.origin === origin && !url.pathname.startsWith('/_next/')) {
    navigationResponses.push({ path: url.pathname, status: response.status(),
      contentType: response.headers()['content-type'] ?? null });
  }
});
const email = 'culture-v2-e2e@example.test'; const password = 'Isolated-Test-2026!';
const anonymousPlayer = process.env.AUTH_PLAYER_ANONYMOUS === 'true';
const friendName = anonymousPlayer ? 'AnonV2Friend' : 'CultureV2Friend';
const friendEmail = anonymousPlayer ? 'anon-v2-friend@example.test' : 'culture-v2-friend@example.test';
try {
  for (const route of ['/', '/mentions-legales', '/confidentialite', '/auth/login']) {
    const response = await page.goto(origin + route); assert.ok(response.ok(), route);
    assert.ok((await page.locator('body').innerText()).length > 40); check(`Public route ${route}`);
  }
  let user;
  if (anonymousPlayer) {
    await page.goto(origin + '/start');
    await page.locator('#username').fill('AnonV2Full');
    await page.getByRole('button', {name:'Commencer à jouer',exact:true}).click();
    await page.waitForURL('**/onboarding');
    const profile=checked(await admin.from('profiles').select('id').eq('username','AnonV2Full').single());
    user=checked(await admin.auth.admin.getUserById(profile.id)).user;
    assert.ok(user.is_anonymous);check('Browser anonymous signup and username create one owned profile');
    await page.reload();assert.equal(new URL(page.url()).pathname,'/onboarding');
    check('Anonymous cookie session survives reload');
  } else {
  await page.goto(origin + '/auth/sign-up');
  await page.locator('#email').fill(email); await page.locator('#password').fill(password);
  await page.locator('#confirmation').fill(password);
  await page.getByRole('button', { name: 'Créer mon compte', exact: true }).click();
  await page.waitForURL(url => url.pathname !== '/auth/sign-up');
  if (process.env.AUTH_ANONYMOUS_E2E === 'true') {
    const {readIsolatedEmailV1,isolatedConfirmationUrlV1}=await import('./isolated-auth-mail-v1.mjs');
    await page.goto(isolatedConfirmationUrlV1(await readIsolatedEmailV1(email)));
    await page.waitForURL(url=>url.pathname==='/auth/username');
  }
  const users = checked(await admin.auth.admin.listUsers()).users;
  user = users.find(u => u.email === email); assert.ok(user); check('Browser signup creates isolated auth user');
  await page.goto(origin + '/auth/username');
  await page.locator('#username').fill('CultureV2Test');
  await page.getByRole('button', { name: 'Continuer', exact: true }).click();
  await page.waitForURL('**/onboarding'); check('Browser public username claim');
  // Explicit login uses the UI, with a fresh browser cookie jar.
  await page.evaluate(() => localStorage.clear());
  await context.clearCookies(); await page.goto(origin + '/auth/login');
  await page.locator('#email').fill(email); await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.waitForURL(url => !url.pathname.startsWith('/auth/login')); check('Browser password login');
  }
  await page.goto(origin + '/onboarding');
  await page.getByRole('button', { name: /Développer ma culture générale/ }).click();
  await page.getByRole('button', { name: 'Continuer', exact: true }).click();
  await page.getByRole('button', { name: /Histoire/ }).click();
  await page.getByRole('button', { name: 'Continuer', exact: true }).click();
  await page.waitForURL(url => ['/start', '/diagnostic'].includes(url.pathname));
  assert.ok(checked(await admin.from('user_onboarding_profiles').select('completed_at').eq('user_id', user.id).single()).completed_at);
  check('Browser onboarding saved through API');
  // Watch the real start response, then answer all ten questions through UI.
  let diagnostic;
  page.on('response', async response => {
    if (response.url().endsWith('/api/diagnostic/start') && response.ok()) diagnostic = await response.json();
  });
  await page.goto(origin + '/diagnostic');
  for (let position = 0; position < 10; position++) {
    for (let n = 0; !diagnostic?.item; n++) { assert.ok(n < 100, 'Diagnostic item unavailable'); await delay(100); }
    const item = diagnostic.item;
    const version = checked(await admin.from('interaction_versions_v2').select('*').eq('release_id', contentRelease)
      .eq('interaction_id', item.interaction.id).single());
    assert.equal(item.interaction.prompt, version.prompt);
    await page.locator('input[name="quiz-answer"], input[placeholder="Ta réponse…"]').first().fill(version.solution_payload.accepted_answers[0]);
    const submitted = page.waitForResponse(r => r.url().endsWith('/api/attempts') && r.request().method() === 'POST');
    await page.getByRole('button', { name: 'Valider', exact: true }).click();
    const response = await submitted; assert.ok(response.ok()); const answer = await response.json();
    assert.equal(answer.isCorrect, true); assert.equal(answer.explanation, version.explanation);
    await page.getByText(version.explanation, { exact: true }).waitFor();
    diagnostic = null;
    await page.getByRole('button', { name: position === 9 ? 'Voir mon profil' : 'Continuer', exact: true }).click();
  }
  const runs = checked(await admin.from('diagnostic_runs').select('status,content_release_id').eq('user_id', user.id));
  assert.ok(runs.some(r => r.status === 'completed' && r.content_release_id === contentRelease));
  check('Ten browser diagnostic questions: V2 prompts, grading, corrections, completion');
  const mission = checked(await admin.from('missions').select('id').eq('validation_status', 'validated')
    .eq('slug', 'externalite-effet-hors-marche').single());
  const steps = checked(await admin.from('mission_steps').select('id,interaction_id').eq('mission_id', mission.id).order('position'));
  await page.goto(`${origin}/missions/${mission.id}`, { waitUntil: 'domcontentloaded' });
  // Discovery card precedes the three interactive steps.
  await page.getByRole('button', { name: 'Comprendre', exact: true }).click();
  await page.getByRole('button', { name: 'Retenir', exact: true }).click();
  await page.getByRole('button', { name: 'Continuer', exact: true }).click();
  const seenTypes = new Set();
  for (const step of steps.filter(s => s.interaction_id)) {
    const version = checked(await admin.from('interaction_versions_v2').select('*').eq('release_id', contentRelease)
      .eq('interaction_id', step.interaction_id).single());
    seenTypes.add(version.interaction_type); await page.getByText(version.prompt, { exact: true }).waitFor();
    const submitted = page.waitForResponse(r => r.url().endsWith('/api/attempts') && r.request().method() === 'POST');
    if (version.interaction_type === 'qcm') {
      const option = version.public_payload.options.find(o => o.id === version.solution_payload.correct_option_id);
      await page.getByRole('button', { name: option.label, exact: true }).click();
    } else if (version.interaction_type === 'true_false') {
      await page.getByRole('button', { name: version.solution_payload.value ? 'Vrai' : 'Faux', exact: true }).click();
    } else {
      await page.locator('input[name="quiz-answer"]').fill(version.solution_payload.accepted_answers[0]);
      await page.getByRole('button', { name: 'Valider', exact: true }).click();
    }
    const response = await submitted; assert.ok(response.ok()); const answer = await response.json();
    assert.equal(answer.isCorrect, true); assert.equal(answer.explanation, version.explanation);
  }
  assert.equal(seenTypes.size, 3);
  await page.getByText('Mission terminée', { exact: true }).waitFor();
  const attempts = checked(await admin.from('attempts').select('content_release_id,is_correct').eq('user_id', user.id));
  assert.ok(attempts.length >= 13 && attempts.every(a => a.content_release_id === contentRelease && a.is_correct));
  assert.ok(checked(await admin.from('xp_events').select('id').eq('user_id', user.id)).length);
  check('Browser mission: QCM / true-false / short answer; V2 attempt pinning and XP');
  // Production regression: the Express /next route creates the mission run on
  // behalf of the player, and must opt into the active immutable V2 release.
  const expressCreatedResponse = await page.request.post(origin + '/api/sessions/express-v1');
  assert.ok(expressCreatedResponse.ok(), 'Express session creation available after Culture G V2');
  const expressCreated = await expressCreatedResponse.json();
  assert.match(expressCreated.sessionId, /^[0-9a-f-]{36}$/i);
  const expressNextResponse = await page.request.post(origin + '/api/sessions/express-v1/next', {
    data: { sessionId: expressCreated.sessionId },
  });
  const expressNext = await expressNextResponse.json();
  assert.ok(expressNextResponse.ok(), `Express V2 next failed: ${expressNextResponse.status()} ${expressNext.error ?? ''}`);
  assert.equal(expressNext.completed, false);
  assert.equal(expressNext.sessionId, expressCreated.sessionId);
  assert.ok(expressNext.currentSlot?.id && expressNext.missionRun?.id);
  const expressRun = checked(await admin.from('mission_runs')
    .select('user_id,mission_id,learning_session_id,session_slot_id,content_release_id,content_client_protocol')
    .eq('id', expressNext.missionRun.id).single());
  assert.equal(expressRun.user_id, user.id);
  assert.equal(expressRun.mission_id, expressNext.mission.id);
  assert.equal(expressRun.learning_session_id, expressCreated.sessionId);
  assert.equal(expressRun.session_slot_id, expressNext.currentSlot.id);
  assert.equal(expressRun.content_release_id, contentRelease);
  assert.equal(expressRun.content_client_protocol, 2);
  const expressRetryResponse = await page.request.post(origin + '/api/sessions/express-v1/next', {
    data: { sessionId: expressCreated.sessionId },
  });
  assert.ok(expressRetryResponse.ok(), 'Express retry must keep the same run');
  const expressRetry = await expressRetryResponse.json();
  assert.equal(expressRetry.missionRun.id, expressNext.missionRun.id);
  assert.equal(expressRetry.missionRun.resumed, true);
  check('Express start and next: V2 run protocol 2, pinned V2 release and idempotent retry');
  if(process.env.CULTURE_G_V3_E2E==='1'){
    const {extraV3Recipe}=await import('./test-content-v3-browser-extra.mjs');
    await extraV3Recipe({page,admin,origin,release:contentRelease,userId:user.id,missionId:mission.id,expressRunId:expressRun.id??expressNext.missionRun.id,check});
    await page.reload();await acknowledgeRewards(page);
  }
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
  await page.goto(origin + '/jeu/defi-du-jour');
  await page.getByRole('button', { name: 'Commencer le défi', exact: true }).click();
  for (let position = 1; position <= 7; position++) {
    const state = await waitForData(async () => checked(await admin.rpc('get_daily_challenge_state_v1',
      { p_actor_id: user.id, p_date: day })), s => s.question?.position === position);
    const q = state.question; await page.getByText(q.prompt, { exact: true }).waitFor();
    const solution = checked(await admin.rpc('get_daily_challenge_answer_context_v1', {
      p_actor_id: user.id, p_run_id: state.runId, p_question_id: q.questionId })).solution;
    if (q.interactionType === 'qcm') {
      const option = q.publicPayload.options.find(o => o.id === solution.correct_option_id);
      await page.getByLabel(option.label, { exact: true }).check();
    } else if (q.interactionType === 'true_false') {
      await page.getByRole('button', { name: solution.value ? 'Vrai' : 'Faux', exact: true }).click();
    } else await page.getByRole('textbox', { name: 'Ta réponse', exact: true }).fill(solution.accepted_answers[0]);
    await page.getByRole('button', { name: 'Valider ma réponse', exact: true }).click();
  }
  await waitForData(async () => checked(await admin.rpc('get_daily_challenge_state_v1',
    { p_actor_id: user.id, p_date: day })), s => s.status === 'completed');
  await page.reload(); await page.getByRole('heading', { name: 'Correction', exact: true }).waitFor();
  assert.equal(readIsolatedSql(`select c.content_release_id from public.daily_challenges_v1 c join public.daily_challenge_runs_v1 r on r.challenge_id=c.id where r.user_id=${uuidLiteral(user.id)}`), contentRelease);
  check('Browser daily challenge: seven answers, correction and V2 snapshot');
  // The second participant is an isolated fixture; signup/onboarding were exercised above.
  const other = checked(await admin.auth.admin.createUser({ email: friendEmail,
    password, email_confirm: true })).user;
  await checked(await admin.from('profiles').update({ username: friendName }).eq('id', other.id));
  const onboarding = checked(await admin.from('user_onboarding_profiles').select('*').eq('user_id', user.id).single());
  await checked(await admin.from('user_onboarding_profiles').insert({ ...onboarding, user_id: other.id }));
  const completed = checked(await admin.from('diagnostic_runs').select('*').eq('user_id', user.id).eq('status', 'completed').eq('analysis_kind','initial').single());
  const { id: ignoredId, ...completedFixture } = completed; void ignoredId;
  await checked(await admin.from('diagnostic_runs').insert({ ...completedFixture, user_id: other.id }));
  const otherContext = await browser.newContext(); const otherPage = await otherContext.newPage();
  otherPage.setDefaultTimeout(30_000);
  await otherPage.goto(origin + '/auth/login'); await otherPage.locator('#email').fill(friendEmail);
  await otherPage.locator('#password').fill(password); await otherPage.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await otherPage.waitForURL(url => !url.pathname.startsWith('/auth/login'));
  await page.goto(origin + '/jeu/amis'); await page.locator('#friend-username').fill(friendName);
  await page.getByRole('button', { name: /Ajouter/ }).first().click();
  await otherPage.goto(origin + '/jeu/amis'); await otherPage.getByRole('button', { name: /Accepter/ }).first().click();
  await waitForData(async () => checked(await admin.rpc('get_friends_overview_v1', { p_actor_id: user.id })),
    overview => overview.friends.some(f => f.username === friendName));
  check('Browser friendship request and acceptance');
  await page.reload(); await page.getByRole('button', { name: `Défier ${friendName}`, exact: true }).first().click();
  let duel;
  try {
    duel=await waitForData(async () => JSON.parse(readIsolatedSql(`select coalesce(jsonb_agg(to_jsonb(d)),'[]') from public.duels d where challenger_id=${uuidLiteral(user.id)}`)), rows => rows.length === 1);
  } catch(error) {
    // Diagnostic only on the disposable stack, never mask a failed UI action.
    const probe=await admin.rpc('create_duel_v1',{p_actor_id:user.id,p_username:friendName});
    throw new Error(`${error.message}; isolated RPC diagnostic: ${probe.error?.code??'RPC_OK'} ${probe.error?.message??'UI action did not create its duel'}`);
  }
  const duelId = duel[0].id;
  assert.equal(duel[0].content_release_id, contentRelease);
  await otherPage.goto(origin + '/jeu/duels'); await otherPage.getByRole('button', { name: /Accepter/ }).first().click();
  // Do not cancel the acceptance server action by navigating immediately after click.
  // The UI navigates only once acceptance has committed.
  await otherPage.waitForURL(`${origin}/jeu/duels/${duelId}`);
  // Each browser submits ten real answers through server actions and its own cookie session.
  // The accepting player is already redirected into its timed first question.
  // Finish that player's run first, then start the challenger's independent timer.
  for (const [participant, actorId] of [[otherPage, other.id], [page, user.id]]) {
    if (participant === page) await participant.goto(`${origin}/jeu/duels/${duelId}`);
    for (let position = 1; position <= 10; position++) {
      const state = await waitForData(async () => checked(await admin.rpc('get_duel_play_state_v1', {
        p_actor_id: actorId, p_duel_id: duelId })), s => s.question?.position === position);
      const q = state.question;
      await participant.getByRole('heading', { name: q.prompt, exact: true }).waitFor();
      const solution = checked(await admin.rpc('get_duel_answer_context_v1', {
        p_actor_id: actorId, p_duel_id: duelId, p_duel_question_id: q.questionId })).solution;
      if (q.interactionType === 'short_answer') await participant.locator('#duel-answer').fill(solution.accepted_answers[0]);
      else {
        const label = q.interactionType === 'true_false' ? (solution.value ? 'VRAI' : 'FAUX') :
          q.publicPayload.options.find(o => o.id === solution.correct_option_id).label;
        await participant.getByLabel(label, { exact: true }).check();
      }
      // QCM/true-false submit immediately on selection; only text answers use the form button.
      if (q.interactionType === 'short_answer')
        await participant.getByRole('button', { name: 'Valider', exact: true }).click();
    }
  }
  await waitForData(async () => checked(await admin.rpc('get_duel_play_state_v1', {
    p_actor_id: user.id, p_duel_id: duelId })), d => d.status === 'completed');
  const duelResult = checked(await admin.rpc('get_duel_result_v1', { p_actor_id: user.id, p_duel_id: duelId }));
  assert.equal(duelResult.challengerScore, 10); assert.equal(duelResult.opponentScore, 10);
  await page.reload();
  const rewards = await acknowledgeRewards(page);
  assert.ok(rewards.some(e => e.type === 'badge_unlock' && e.badgeKey === 'duel-1'), 'First duel badge celebrated');
  await page.getByRole('button', { name: 'Voir la correction', exact: true }).click();
  await page.getByRole('heading', { name: 'Correction des 10 questions', exact: true }).waitFor();
  await otherContext.close(); check('Browser duel: invitation, acceptance, twenty graded answers and correction');
  for (const route of ['/jeu', '/jeu/profil', '/jeu/amis', '/jeu/duels']) {
    const response = await page.goto(origin + route); assert.ok(response.ok());
    assert.ok((await page.locator('body').innerText()).length > 40); check(`Authenticated route ${route}`);
  }
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(origin + '/jeu');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await page.screenshot({ path: `${proofDir}/mobile-home.png`, fullPage: true }); check('Mobile authenticated layout without horizontal overflow');
  if (anonymousPlayer) await context.storageState({path:'.editorial-backups/anonymous-fixture-storage.json'});
  assert.deepEqual(errors, []); proof.status = 'PASS';
} catch (error) {
  proof.status = 'FAIL'; proof.failure = error.message;
  proof.pagePath = new URL(page.url()).pathname;
  proof.navigationResponses = navigationResponses.slice(-30);
  proof.cookieMetadata = (await context.cookies()).map(({ name, domain, path, secure, httpOnly }) => ({ name, domain, path, secure, httpOnly }));
  proof.localStorageKeys = await page.evaluate(() => Object.keys(localStorage));
  if (existsSync('.editorial-backups/e2e-next.log')) {
    let serverLog = readFileSync('.editorial-backups/e2e-next.log', 'utf8').split('\n').slice(-100).join('\n');
    for (const key of ['SUPABASE_SECRET_KEY', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'VERCEL_OIDC_TOKEN'])
      if (process.env[key]) serverLog = serverLog.split(process.env[key]).join('[REDACTED]');
    serverLog = serverLog.replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[REDACTED_JWT]');
    writeFileSync(`${proofDir}/server.log`, serverLog);
  }
  await page.screenshot({ path: `${proofDir}/failure.png`, fullPage: true });
  throw error;
} finally {
  writeFileSync(`${proofDir}/result.json`, JSON.stringify(proof, null, 2) + '\n');
  await browser.close();
}
