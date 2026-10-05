import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync, existsSync, globSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { registerHooks } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import "./player-progression-test-runtime.mts";

const read = (path: string) => readFileSync(path, "utf8");
const baseline = (path: string) => execFileSync("git", ["show", `HEAD:${path}`], { encoding: "utf8" });
// Historical checkpoint: inspect these surfaces, independently of the current delivery scope.
const surfaces = [
  "components/learning/knowledge-diagram-v1.tsx", "app/missions/[missionId]/page.tsx", "components/mission-runner.tsx", "components/learning/learning-card-v1.tsx",
  "components/brain/brain-visual-v2.tsx", "components/brain/brain-explorer-v2.tsx", "components/brain/brain-domain-modules.tsx", "components/brain/brain-domain-overview.tsx", "components/brain/brain-overview.tsx", "components/brain/brain-visual-v1.tsx",
  "components/diagnostic-runner.tsx", "app/diagnostic/result/page.tsx", "components/design/domain-name-icon-v1.tsx",
  "components/knowledge/knowledge-overview.tsx", "components/progression/progression-overview.tsx", "components/progression/global-rating-history.tsx", "components/progression/domain-evolution-list.tsx",
  "components/league/weekly-league-overview.tsx", "components/auth-form-v1.tsx", "components/username-form-v1.tsx", "components/onboarding-flow.tsx", "app/error.tsx", "app/not-found.tsx",
];
for (const path of surfaces) {
  assert.doesNotMatch(read(path), /dangerouslySetInnerHTML|window\.innerWidth|https?:\/\/|<img|Exploria|#[0-9a-f]{3,8}\b/i, path);
}
const originalPackage = JSON.parse(baseline("package.json")), currentPackage = JSON.parse(read("package.json"));
assert.deepEqual(currentPackage.dependencies, originalPackage.dependencies, "Dependencies unchanged");
assert.deepEqual(currentPackage.devDependencies, originalPackage.devDependencies, "Dev dependencies unchanged");
assert.equal(currentPackage.scripts.build, originalPackage.scripts.build, "Build unchanged");
// Permit only the centralized product name change on otherwise frozen surfaces.
const withoutBranding = (source: string) => source
  .replace(/^import \{ APP_NAME \} from "@\/lib\/config\/app-config";\n/gm, "")
  .replace(/title: APP_NAME/g, 'title: "Culture Point G"')
  .replace(/\{APP_NAME\}/g, "Culture Point G")
  .replace("Préparation du diagnostic...", "Préparation du diagnostic…")
  .replace("Préparation de ton profil...", "Préparation de ton profil…");
const routes = ["app/missions/[missionId]/page.tsx", "app/protected/brain/page.tsx", "app/protected/brain/[domainSlug]/page.tsx", "app/diagnostic/page.tsx", "app/diagnostic/result/page.tsx", "app/protected/knowledge/page.tsx", "app/protected/progression/page.tsx", "app/protected/league/page.tsx", "app/auth/login/page.tsx", "app/auth/username/page.tsx", "app/onboarding/page.tsx"];
for (const path of routes) assert.ok(existsSync(path), path);
for (const path of ["app/layout.tsx", ...routes.filter(path => !surfaces.includes(path) && path !== "app/missions/[missionId]/page.tsx")]) assert.equal(withoutBranding(read(path)), withoutBranding(baseline(path)), `Routes/navigation frozen except branding: ${path}`);
assert.match(read("app/globals.css"), /--cosmic-background:/);
assert.match(read("app/globals.css"), /prefers-reduced-motion/);
assert.match(read("app/protected/layout.tsx"), /pb-\[calc\(64px\+env\(safe-area-inset-bottom\)\)\]/);
function namedFunctions(path: string, source: string) {
  const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found = new Map<string, string>();
  function visit(node: ts.Node) { if (ts.isFunctionDeclaration(node) && node.name) found.set(node.name.text, node.getText(ast)); ts.forEachChild(node, visit); }
  visit(ast); return found;
}
// RC1 permits only the two reviewed submit guards; scoring/navigation stay frozen.
// Their same-tick behavior is exercised by test-rc1-submit-guards-v1.mts.
function rc1ExpectedAction(source: string) {
  return source
    .replace("(index) =>\n          index + 1,", "(index) =>\n          index === currentIndex ? index + 1 : index,")
    .replace("if (isSubmitting) return;", "if (submitPending.current) return;")
    .replace("    setIsSubmitting(true);", "    submitPending.current = true;\n    setIsSubmitting(true);")
    .replace("    } finally {\n      setIsSubmitting(", "    } finally {\n      submitPending.current = false;\n      setIsSubmitting(");
}
for (const [path, names] of [
  ["components/diagnostic-runner.tsx", ["loadQuestion", "submitAnswer", "continueDiagnostic", "getInteractionType", "getPublicPayload", "getDomainId"]],
  ["components/onboarding-flow.tsx", ["toggleDomain", "completeOnboarding"]],
  ["components/auth-form-v1.tsx", ["submit", "googleLogin"]],
  ["components/mission-runner.tsx", ["startMission", "submitAnswer", "completeMission", "goNext"]],
] as const) for (const name of names) assert.equal(namedFunctions(path, read(path)).get(name), namedFunctions(path, rc1ExpectedAction(baseline(path).replace("Impossible d'enregistrer ton onboarding. Réessaie.", "Impossible d’enregistrer tes préférences. Réessaie dans un instant."))).get(name), `${path} ${name} frozen except RC1 guards`);
const resultPath = "app/diagnostic/result/page.tsx";
const businessResult = (source: string) => source.slice(source.indexOf("  const supabase ="), source.indexOf("  // 5. Render"));
assert.equal(businessResult(read(resultPath)), businessResult(baseline(resultPath)), "Diagnostic calculations/queries unchanged");
assert.match(read("components/auth-form-v1.tsx"), /process\.env\.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true"/);
assert.match(read("app/protected/layout.tsx"), /app-shell-v3.*lg:pl-\[232px\]/);
console.log("PASS frozen routes/layout and Eurésia CSS, exact actions and Diagnostic calculations; no new dependencies, models or transports");

// Deterministic client presentation states: no effects or network, real JSX and controls.
const state = { values: [] as unknown[], cursor: 0 };
const hooks = {
  useState(initial: unknown) { const index = state.cursor++; return [index in state.values ? state.values[index] : typeof initial === "function" ? (initial as () => unknown)() : initial, () => {}]; },
  useRef(initial: unknown) { return { current: initial }; }, useEffect() {},
  useActionState() { return [{ error: "" }, () => {}, false]; },
};
Object.assign(globalThis, { __productDesignHooks: hooks });
registerHooks({ resolve(specifier, context, next) {
  if (specifier === "react" && /\/(diagnostic-runner|onboarding-flow|auth-form-v1|username-form-v1|mission-runner)\.tsx$/.test(context.parentURL ?? "")) return { url: "data:text/javascript," + encodeURIComponent("export const {useState,useRef,useEffect,useActionState}=globalThis.__productDesignHooks;"), shortCircuit: true };
  if (specifier === "next/navigation") return { url: "data:text/javascript," + encodeURIComponent("export const useRouter=()=>({push(){},refresh(){}});export const usePathname=()=>'/protected/brain';export const redirect=path=>{throw new Error('redirect:'+path)};export const notFound=()=>{throw new Error('notFound')};"), shortCircuit: true };
  if (specifier === "@/lib/supabase/client") return { url: "data:text/javascript,export const createClient=()=>({auth:{}});", shortCircuit: true };
  if (specifier === "@/app/auth/username/actions") return { url: "data:text/javascript,export const claimUsernameAction=()=>{};", shortCircuit: true };
  if (specifier === "@/lib/supabase/server" && context.parentURL?.endsWith("/diagnostic/result/page.tsx")) return {
    url: "data:text/javascript," + encodeURIComponent(`export const createClient=async()=>({auth:{getUser:async()=>({data:{user:{id:'fixture'}}})},from:table=>{const rows=globalThis.__productResultRows[table];let single=false;const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>q,maybeSingle:()=>{single=true;return q},then:resolve=>Promise.resolve({data:single?rows[0]:rows,error:null}).then(resolve)};return q}});`), shortCircuit: true
  };
  return next(specifier, context);
}});
const pages: Record<string, string> = {};
function render(name: string, component: React.ElementType, props: Record<string, unknown>, values: unknown[] = []) {
  state.values = values; state.cursor = 0;
  const html = renderToStaticMarkup(React.createElement(component, props)); pages[name] = html;
  assert.doesNotMatch(html, /mastery|confidence|Exploria|<image|NaN/i);
  return html;
}
const example = JSON.parse(read("docs/player-progression-v1.example.json"));
const { DomainNameIconV1, domainSlugFromNameV1 } = await import("../components/design/domain-name-icon-v1.tsx");
for (const domain of example.domains) {
  assert.equal(domainSlugFromNameV1(domain.name), domain.slug);
  assert.ok(renderToStaticMarkup(React.createElement(DomainNameIconV1, { name: domain.name })).includes(`var(--domain-${domain.slug})`));
}
assert.equal(domainSlugFromNameV1("Inconnu"), "neutral");
const { AuthFormV1 } = await import("../components/auth-form-v1.tsx");
for (const mode of ["login", "signup", "forgot", "update"]) {
  const html = render(`auth-${mode}`, AuthFormV1, { mode });
  assert.match(html, /min-h-11/); assert.equal((html.match(/<h1/g) ?? []).length, 1);
}
const { UsernameFormV1 } = await import("../components/username-form-v1.tsx");
render("username", UsernameFormV1, {});
const { OnboardingFlow } = await import("../components/onboarding-flow.tsx");
const domains = example.domains.map((d: { slug: string; name: string }) => ({ id: d.slug, name: d.name }));
assert.match(render("onboarding-1", OnboardingFlow, { domains }), /Eurésia/);
const onboard = render("onboarding-2", OnboardingFlow, { domains }, [2, "learn", ["history", "science", "sport"], false, null]);
assert.equal((onboard.match(/aria-pressed="true"/g) ?? []).length, 3);
assert.equal((onboard.match(/<button[^>]*disabled=""/g) ?? []).length, 4);
const { DiagnosticRunner } = await import("../components/diagnostic-runner.tsx");
const question = (type: string) => ({ diagnosticRunId: "run", targetQuestionCount: 21, answeredCount: 4, resumed: false,
  item: { id: "item", position: 5, domainId: "history", interaction: { id: "interaction", interactionType: type, prompt: "Pourquoi cette connaissance est-elle utile ?", publicPayload: { options: [{ id: "a", label: "Une réponse complète, longue et lisible à 320 px" }, { id: "b", label: "Autre réponse" }] } } } });
function assertQuizAnswer(html: string, path: string) {
  const inputs = html.match(/<input\b[^>]*>/g) ?? [];
  assert.equal(inputs.length, 1, `${path}: one answer field`);
  const input = inputs[0];
  assert.match(input, /type="text"/);
  assert.match(input, /autocomplete="off"/i);
  assert.match(input, /name="quiz-answer"/);
  assert.match(input, /aria-label="[^"]+"/);
  assert.doesNotMatch(input, /(?:autocomplete|name|id)="[^"]*(?:cc-|card|credit|number|address|email|password|one-time-code|given-name|family-name)[^"]*"/i);
  assert.doesNotMatch(input, /disabled=""|inputmode=|autocorrect="off"|autocapitalize="none"|spellcheck="false"/i);
  assert.match(html, /<button(?![^>]*disabled="")[^>]*>Valider<\/button>/);

  // Exercise the production input handlers: ordinary text remains intact and Enter submits.
  const ast = ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const handlers = new Map<string, string>();
  function visit(node: ts.Node) {
    if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(ast) === "Input") {
      for (const attr of node.attributes.properties) {
        if (ts.isJsxAttribute(attr) && attr.initializer && ts.isJsxExpression(attr.initializer) && attr.initializer.expression) {
          handlers.set(attr.name.getText(ast), attr.initializer.expression.getText(ast));
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  let answer = "", submits = 0;
  const scope = { setShortAnswer: (value: string) => { answer = value; }, setError() {},
    submitAnswer: () => { submits++; }, canSubmit: true, hasAnswer: true, result: null, feedback: null, isLoading: false };
  function handler(name: string, overrides: Record<string, unknown> = {}) {
    assert.ok(handlers.has(name), `${path}: ${name} retained`);
    const values = { ...scope, ...overrides };
    const js = ts.transpileModule(`const handler = ${handlers.get(name)};`, { compilerOptions: { target: ts.ScriptTarget.ESNext } }).outputText;
    return new Function(...Object.keys(values), `${js}\nreturn handler;`)(...Object.values(values));
  }
  const text = "L'été d’Élise en 1789";
  handler("onChange")({ target: { value: text } });
  assert.equal(answer, text, `${path}: accents, apostrophes and numbers preserved`);
  handler("onKeyDown")({ key: "a" });
  assert.equal(submits, 0);
  handler("onKeyDown")({ key: "Enter" });
  assert.equal(submits, 1, `${path}: Enter still validates`);
  handler("onKeyDown", { result: {}, feedback: {} })({ key: "Enter" });
  handler("onKeyDown", { canSubmit: false, hasAnswer: false })({ key: "Enter" });
  if (path.includes("mission-runner")) handler("onKeyDown", { isLoading: true })({ key: "Enter" });
  assert.equal(submits, 1, `${path}: existing submission guards retained`);
}
for (const type of ["qcm", "true_false", "short_answer"]) {
  const html = render(`diagnostic-${type}`, DiagnosticRunner, { domains }, [question(type), "a", true, "Réponse", null, false, false, null, false]);
  assert.match(html, /role="progressbar"/);
  assert.equal((html.match(/bg-primary text-primary-foreground/g) ?? []).length, 1);
  if (type === "short_answer") assertQuizAnswer(html, "components/diagnostic-runner.tsx"); else assert.match(html, /aria-pressed="true"/);
}
for (const correct of [true, false]) {
  const html = render(`diagnostic-feedback-${correct}`, DiagnosticRunner, { domains }, [question("qcm"), "a", null, "", { isCorrect: correct, explanation: "Explication serveur complète qui reste visible pour apprendre.", diagnosticProgress: { answeredCount: 5 } }, false, false, null, false]);
  assert.match(html, /role="status" aria-live="polite"/); assert.ok(html.includes(correct ? "Bonne réponse" : "Pas tout à fait"));
}
const { MissionRunner } = await import("../components/mission-runner.tsx");
const missionProps = { mission: { id: "fixture", title: "Une connaissance à construire", description: null, estimatedDurationSeconds: 60 },
  steps: ["discovery", "comprehension", "reactivation", "challenge"].map((role, i) => ({ id: `step-${i}`, position: i + 1, role, publicPayload: {}, interaction: i ? { id: `interaction-${i}`, interactionType: ["qcm", "true_false", "short_answer"][i - 1], prompt: "Pourquoi cette connaissance est-elle utile ?", publicPayload: { options: [{ id: "a", label: "Une réponse longue, complète et lisible même à 320 px" }, { id: "b", label: "Autre réponse" }] }, baseDifficulty: 1 } : null })) };
for (const index of [1, 2, 3]) {
  const html = render(`mission-${index}`, MissionRunner, missionProps, ["run", false, null, index, false, null, "a", true, "Réponse", null, [], false, false, null, 0]);
  if (index === 3) assertQuizAnswer(html, "components/mission-runner.tsx");
}
console.log("PASS quiz answer presentation: text, autocomplete off, neutral name, accessible input, ordinary keyboard text and Enter submission guards");
for (const correct of [true, false]) render(`mission-feedback-${correct}`, MissionRunner, missionProps, ["run", false, null, 1, false, null, "a", null, "", { isCorrect: correct, explanation: "Explication serveur intégralement lisible.", learningState: { state: "learning" } }, [], false, false, null, 0]);
render("mission-completion", MissionRunner, missionProps, ["run", false, null, 3, true, { correctAnswers: 2, totalAnswers: 3, xpAwarded: 15, totalXp: 150, playerProgress: { level: 2, xpIntoLevel: 50, xpNeededForLevel: 200, xpRemaining: 150, progress: 0.25 }, streak: { currentStreak: 3, longestStreak: 4, streakEventCreated: true } }, null, null, "", null, [{ learningState: { state: "learning" } }], false, false, null, 0]);
Object.assign(globalThis, { __productResultRows: {
  diagnostic_runs: [{ id: "diagnostic", completed_at: "2026-10-01" }],
  user_global_ratings: [{ rating: 420, estimate_status: "initial_estimate", confidence: 0.3, evidence_count: 21 }],
  domains: example.domains.map((d: { domainId: string; name: string; sortOrder: number }) => ({ id: d.domainId, name: d.name, sort_order: d.sortOrder })),
  user_domain_ratings: example.domains.map((d: { domainId: string }, i: number) => ({ domain_id: d.domainId, rating: 300 + i * 30, estimate_status: "initial_estimate", confidence: 0.3, evidence_count: 3 })),
} });
const { default: ResultPage } = await import("../app/diagnostic/result/page.tsx");
const resultBoundary = ResultPage() as React.ReactElement<{ children: React.ReactElement }>;
const resultChild = resultBoundary.props.children;
const resultTree = await (resultChild.type as () => Promise<React.ReactElement>)();
pages["diagnostic-result"] = renderToStaticMarkup(resultTree);
assert.equal((pages["diagnostic-result"].match(/home-domain-icon/g) ?? []).length, 7);
assert.match(pages["diagnostic-result"], /Commencer à progresser/);
assert.match(pages["diagnostic-result"], /Eurésia/);
assert.doesNotMatch(pages["diagnostic-result"], /confidence|mastery/);
const { KnowledgeOverview } = await import("../components/knowledge/knowledge-overview.tsx");
const knowledge = { nodes: [], summary: { totalSeen: 0, reviewDueCount: 0, fragileCount: 0, learningCount: 0, masteredCount: 0 } };
render("knowledge-empty", KnowledgeOverview, { knowledge, filter: "all" });
render("knowledge", KnowledgeOverview, { filter: "all", knowledge: { ...knowledge, nodes: [{ knowledgeNodeId: "fixture", title: "Une connaissance à consolider", slug: "node", domain: { slug: "history", name: "Histoire" }, theme: { slug: "france", name: "Histoire de France" }, chapter: { slug: "chapter" }, stateLabel: "En apprentissage", reviewDue: true, lastSeenAt: "2026-10-01", missionId: "fixture" }] } });
const { ProgressionOverview } = await import("../components/progression/progression-overview.tsx");
render("progression", ProgressionOverview, { progression: example });
const { WeeklyLeagueOverview } = await import("../components/league/weekly-league-overview.tsx");
render("league", WeeklyLeagueOverview, { league: { startsAt: "2026-09-28T00:00Z", endsAt: "2026-10-05T00:00Z", tierLevel: 1, participants: 10, standings: Array.from({ length: 10 }, (_, i) => ({ rank: i + 1, leaguePoints: 50 - i, isCurrentUser: i === 0, displayName: "Joueur", zone: i < 3 ? "promotion" : "maintien" })) } });
const { BrainOverview } = await import("../components/brain/brain-overview.tsx");
const { presentBrainDomains } = await import("../lib/progression/brain-presentation-v1.ts");
render("brain", BrainOverview, { domains: presentBrainDomains(example, knowledge as never) });
const { LearningCardMobilePanel } = await import("../components/learning/learning-card-v1.tsx");
const payload = { kind: "learning_card_v2", title: "Une connaissance à construire", coreIdea: "Une idée à retenir, intégralement conservée.", explanation: "L’explication permet de comprendre la connaissance.", context: "Contexte complet.", whyItMatters: "Pourquoi c’est important.", body: "Une idée à retenir.", keyPoints: ["Premier point", "Deuxième point", "Troisième point"], misconception: { claim: "Idée reçue", correction: "Correction complète" }, memoryHook: "Mémo" };
for (const panel of [1, 2, 3]) render(`learning-${panel}`, LearningCardMobilePanel, { payload, panel });
const { default: ErrorPage } = await import("../app/error.tsx");
const { default: NotFound } = await import("../app/not-found.tsx");
render("error", ErrorPage, { reset: () => {} }); render("not-found", NotFound, {});
console.log("PASS rendered auth, username, onboarding selection, Diagnostic types/feedback, empty Knowledge, Progression, League, Brain, Learning panels and error states");

if (process.argv.includes("--write-preview")) {
  const { default: postcss } = await import("postcss");
  const { default: tailwind } = await import("tailwindcss");
  const css = await postcss([tailwind("./tailwind.config.ts")]).process(read("app/globals.css"), { from: "app/globals.css" });
  const compiled = globSync(".next/static/**/*.css").map(file => read(file)).join("\n").replace(/url\(([^)]+)\)/g, (match, raw: string) => {
    const name = raw.replace(/["']/g, "").split("/").at(-1)!;
    const files = globSync(`.next/static/**/${name}`);
    return name.endsWith(".woff2") && files.length ? `url(data:font/woff2;base64,${readFileSync(files[0]).toString("base64")})` : match;
  });
  const { ProductNavigationLinksV1 } = await import("../components/product-navigation-v1.tsx");
  const nav = renderToStaticMarkup(React.createElement(ProductNavigationLinksV1, { pathname: "/protected/brain" }));
  mkdirSync("/tmp/cpg26-rollout", { recursive: true });
  for (const [name, html] of Object.entries(pages)) writeFileSync(`/tmp/cpg26-rollout/${name}.html`, `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${compiled}\n${css.css}</style></head><body style="font-family:'Plus Jakarta Sans',sans-serif"><div class="pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-0">${nav}<div class="mx-auto w-full max-w-[1200px] px-4 py-4">${html}</div></div></body></html>`);
}
