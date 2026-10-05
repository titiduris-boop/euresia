// Concrete RC1 regressions: same-tick Mission advance and onboarding POST.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
function productionAction(path: string, name: string, scope: Record<string, unknown>) {
  const file = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let action: ts.FunctionDeclaration | undefined;
  const visit = (node: ts.Node) => { if (ts.isFunctionDeclaration(node) && node.name?.text === name) action = node; ts.forEachChild(node, visit); };
  visit(file); assert.ok(action, name);
  const compiled = ts.transpileModule(action.getText(file), { compilerOptions: { target: ts.ScriptTarget.ESNext } }).outputText;
  return new Function(...Object.keys(scope), compiled + `\nreturn ${name};`)(...Object.values(scope));
}
let index = 0;
const goNext = productionAction("components/mission-runner.tsx", "goNext", {
  currentIndex: 0, steps: [0, 1, 2, 3], setCurrentIndex: (update: (index: number) => number) => { index = update(index); },
});
goNext(); goNext(); assert.equal(index, 1, "Two events from the same rendered step advance once");
index = 2; goNext(); assert.equal(index, 2, "An obsolete callback cannot skip a later step");

let posts = 0, resolve!: (response: Response) => void;
const oldFetch = globalThis.fetch;
globalThis.fetch = async () => { posts++; return new Promise<Response>(done => { resolve = done; }); };
const pending = { current: false };
const errors: unknown[] = [], navigations: string[] = [];
const complete = productionAction("components/onboarding-flow.tsx", "completeOnboarding", {
  submitPending: pending, motivation: "learn", selectedDomains: ["history"], setStep() {}, setIsSubmitting() {},
  setError: (message: unknown) => errors.push(message), router: { push: (url: string) => navigations.push(url), refresh() {} },
});
const oldError = console.error;
try {
  const first = complete(); await complete(); assert.equal(posts, 1, "One POST before React renders pending state");
  resolve(Response.json({ ok: true })); await first; assert.deepEqual(navigations, ["/start"]);
  globalThis.fetch = async () => { posts++; throw new Error("Private backend message"); };
  console.error = () => {};
  await complete(); assert.equal(pending.current, false, "Failure releases the guard for retry");
  assert.equal(errors.at(-1), "Impossible d’enregistrer tes préférences. Réessaie dans un instant.");
  await complete(); assert.equal(posts, 3);
} finally { globalThis.fetch = oldFetch; console.error = oldError; }
const questionPending = { current: false };
let questionPosts = 0, finishQuestion!: (response: Response) => void;
const questionFetch = globalThis.fetch;
const submitQuestion = productionAction("components/playable-question.tsx", "submitAnswer", {
  selectedOption: "a", answerPending: questionPending, result: null, startedAt: Date.now(), interactionId: "fixture",
  setIsLoading() {}, setError() {}, setResult() {},
});
try {
  globalThis.fetch = async () => { questionPosts++; return new Promise<Response>(done => { finishQuestion = done; }); };
  const first = submitQuestion(); await submitQuestion(); assert.equal(questionPosts, 1, "Legacy question shares the same-tick submit guard");
  finishQuestion(Response.json({ isCorrect: true })); await first;
  globalThis.fetch = async () => { throw new Error("network"); };
  await submitQuestion(); assert.equal(questionPending.current, false);
} finally { globalThis.fetch = questionFetch; }

let signouts = 0, finishSignout!: (result: { error: unknown }) => void;
const logoutPending = { current: false }, logoutMessages: unknown[] = [], logoutRoutes: string[] = [];
let signOut = async () => { signouts++; return new Promise<{ error: unknown }>(done => { finishSignout = done; }); };
const logout = productionAction("components/logout-button.tsx", "logout", {
  pending: logoutPending, setBusy() {}, setMessage: (message: unknown) => logoutMessages.push(message),
  createClient: () => ({ auth: { signOut: () => signOut() } }),
  router: { replace: (url: string) => logoutRoutes.push(url), refresh() {} },
});
const logoutFetch = globalThis.fetch;
try {
  globalThis.fetch = async () => Response.json({ ok: true });
  const first = logout(); await logout(); assert.equal(signouts, 1);
  finishSignout({ error: new Error("private@example.invalid") }); await first;
  assert.equal(logoutPending.current, false); assert.deepEqual(logoutRoutes, []);
  assert.equal(logoutMessages.at(-1), "Impossible de te déconnecter. Réessaie dans un instant.");
  signOut = async () => { signouts++; throw new Error("network"); };
  await logout(); assert.equal(logoutPending.current, false, "Thrown auth failure is recoverable");
  signOut = async () => { signouts++; return { error: null }; };
  globalThis.fetch = async () => { throw new Error("cleanup network failure"); };
  await logout(); assert.deepEqual(logoutRoutes, ["/auth/login"], "Successful signout returns to login even if next-cookie cleanup fails");
} finally { globalThis.fetch = logoutFetch; }
assert.match(readFileSync("lib/supabase/admin.ts", "utf8"), /^import "server-only";/);
console.log("PASS RC1 same-tick Mission advance, stale callback, onboarding submit/retry, logout error/retry/double-click and privileged server boundary");
