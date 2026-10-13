import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { createClient } from '@supabase/supabase-js';

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Isolated GitHub runner required');
process.loadEnvFile('.env.local');
assert.equal(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname, '127.0.0.1');
assert.equal(process.env.CONTENT_VERSIONING_V2, '1');
const origin = 'http://127.0.0.1:3000';
const proofDir = '.editorial-backups/e2e-proof'; mkdirSync(proofDir, { recursive: true });
const proof = { commit: process.env.GITHUB_SHA, hostedDatabaseWrites: 0, checks: [], status: 'RUNNING' };
const check = name => { proof.checks.push(name); console.log(`PASS ${name}`); };
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY,
  { auth: { persistSession: false } });
const checked = result => { if (result.error) throw result.error; return result.data; };
for (let i = 0; ; i++) {
  try { if ((await fetch(origin)).ok) break; } catch { /* startup */ }
  if (i > 120) throw new Error('Next server did not start'); await delay(1000);
}
const browser = await chromium.launch(); const context = await browser.newContext();
const page = await context.newPage(); page.setDefaultTimeout(30_000);
const errors = []; page.on('pageerror', e => errors.push(e.message));
const email = 'culture-v2-e2e@example.test'; const password = 'Isolated-Test-2026!';
try {
  for (const route of ['/', '/mentions-legales', '/confidentialite', '/auth/login']) {
    const response = await page.goto(origin + route); assert.ok(response.ok(), route);
    assert.ok((await page.locator('body').innerText()).length > 40); check(`Public route ${route}`);
  }
  await page.goto(origin + '/auth/sign-up');
  await page.locator('#email').fill(email); await page.locator('#password').fill(password);
  await page.locator('#confirmation').fill(password);
  await page.getByRole('button', { name: 'Créer mon compte', exact: true }).click();
  await page.waitForURL(url => !url.pathname.startsWith('/auth/sign-up'));
  const users = checked(await admin.auth.admin.listUsers()).users;
  const user = users.find(u => u.email === email); assert.ok(user); check('Browser signup creates isolated auth user');
  // Explicit login uses the UI, with a fresh browser cookie jar.
  await context.clearCookies(); await page.goto(origin + '/auth/login');
  await page.locator('#email').fill(email); await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click();
  await page.waitForURL(url => !url.pathname.startsWith('/auth/login')); check('Browser password login');
  await page.goto(origin + '/onboarding');
  await page.getByRole('button', { name: /Développer ma culture générale/ }).click();
  await page.getByRole('button', { name: 'Continuer', exact: true }).click();
  await page.getByRole('button', { name: /Histoire/ }).click();
  await page.getByRole('button', { name: 'Continuer', exact: true }).click();
  await page.waitForURL('**/start');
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
    const version = checked(await admin.from('interaction_versions_v2').select('*').eq('release_id', 'e2e-v2')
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
  assert.ok(runs.some(r => r.status === 'completed' && r.content_release_id === 'e2e-v2'));
  check('Ten browser diagnostic questions: V2 prompts, grading, corrections, completion');
  const mission = checked(await admin.from('missions').select('id').eq('validation_status', 'validated').limit(1).single());
  const steps = checked(await admin.from('mission_steps').select('id,interaction_id').eq('mission_id', mission.id).order('position'));
  await page.goto(`${origin}/missions/${mission.id}`);
  // Discovery card precedes the three interactive steps.
  await page.getByRole('button', { name: 'Comprendre', exact: true }).click();
  await page.getByRole('button', { name: 'Retenir', exact: true }).click();
  await page.getByRole('button', { name: 'Continuer', exact: true }).click();
  const seenTypes = new Set();
  for (const step of steps.filter(s => s.interaction_id)) {
    const version = checked(await admin.from('interaction_versions_v2').select('*').eq('release_id', 'e2e-v2')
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
  assert.ok(attempts.length >= 13 && attempts.every(a => a.content_release_id === 'e2e-v2' && a.is_correct));
  assert.ok(checked(await admin.from('xp_events').select('id').eq('user_id', user.id)).length);
  check('Browser mission: QCM / true-false / short answer; V2 attempt pinning and XP');
  for (const route of ['/jeu', '/jeu/profil', '/jeu/amis', '/jeu/duels']) {
    const response = await page.goto(origin + route); assert.ok(response.ok());
    assert.ok((await page.locator('body').innerText()).length > 40); check(`Authenticated route ${route}`);
  }
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(origin + '/jeu');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await page.screenshot({ path: `${proofDir}/mobile-home.png`, fullPage: true }); check('Mobile authenticated layout without horizontal overflow');
  assert.deepEqual(errors, []); proof.status = 'PASS';
} catch (error) {
  proof.status = 'FAIL'; proof.failure = error.message;
  proof.pagePath = new URL(page.url()).pathname;
  await page.screenshot({ path: `${proofDir}/failure.png`, fullPage: true });
  throw error;
} finally {
  writeFileSync(`${proofDir}/result.json`, JSON.stringify(proof, null, 2) + '\n');
  await browser.close();
}
