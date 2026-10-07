import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
await import("./test-learning-cards-v2.mts");
const read = (path: string) => readFileSync(path, "utf8");
const original = (path: string) => execFileSync("git", ["show", `HEAD:${path}`], { encoding: "utf8" });
const path = "components/mission-runner.tsx";
const source = read(path);
function functions(text: string) {
  const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found = new Map<string, string>();
  function visit(node: ts.Node) {
    if (ts.isFunctionDeclaration(node) && node.name) found.set(node.name.text, node.getText(file));
    ts.forEachChild(node, visit);
  }
  visit(file); return found;
}
for (const name of ["startMission", "goNext", "completeMission", "submitAnswer"]) {
  // Reviewed RC1 guard: a repeated event cannot skip the next step.
  const expected = original(path)
    .replace("(index) =>\n          index + 1,", "(index) =>\n          index === currentIndex ? index + 1 : index,")
    .replace("if (resume && resume.missionRunId !== startData.missionRunId) setCurrentIndex(0);", "if (resume && resume.missionRunId !== startData.missionRunId) { setCurrentIndex(0); setGameplayAnswers([]); }")
    .replace("missionId:\n                    mission.id,\n\n                  timezone:", "missionId:\n                    mission.id,\n\n                  sessionId,\n\n                  timezone:")
    .replace("navigating = true;\n        window.location.replace(`/express/continue?sessionId=${encodeURIComponent(sessionId)}`);", "setMissionCompletion(completion);\n        setIsFinished(true);")
    .replace("    let navigating = false;\n", "")
    .replace("if (!navigating) {\n        completionPending.current = false;\n        setIsCompleting(false);\n      }", "completionPending.current = false;\n      setIsCompleting(false);")
    .replace("const attempt =\n        data as AttemptResponse;\n\n      setResult(", "const attempt =\n        data as AttemptResponse;\n\n      const interactiveIndex = steps.slice(0, currentIndex + 1).filter(step => step.role !== \"discovery\").length - 1;\n      setGameplayAnswers(previous => { const next = [...previous]; next[interactiveIndex] = attempt.isCorrect; return next; });\n\n      setResult(");
  assert.equal(functions(source).get(name), functions(expected).get(name), `${name}: frozen except RC1 advance guard`);
}
const endpoints = (text: string) => [...text.matchAll(/"(\/api\/[^"\s]+)"/g)].map(match => match[1]);
assert.deepEqual(endpoints(source), endpoints(original(path)));
assert.equal((source.match(/await fetch\(/g) ?? []).length, 3);
for (const type of ["qcm", "true_false", "short_answer"]) assert.ok(source.includes(`"${type}"`));
for (const role of ["discovery", "comprehension", "reactivation", "challenge"]) assert.ok(source.includes(`"${role}"`));
assert.match(source, /<DiscoveryCard\s+payload=\{currentStep.publicPayload\}\s+onContinue=\{goNext\}/);
assert.match(source, /role="status" aria-live="polite"/);
assert.match(source, /Bien joué\./); assert.match(source, /Pas tout à fait/);
assert.match(source, /result\s*\.explanation/);
assert.match(source, /aria-pressed=\{selectedOption === option.id\}/);
assert.match(source, /aria-pressed=\{booleanAnswer === true\}/);
assert.match(source, /aria-pressed=\{booleanAnswer === false\}/);
assert.match(source, /aria-label=\{interaction.prompt\}/);
assert.match(source, /Check aria-hidden/); assert.match(source, /X aria-hidden/);
assert.doesNotMatch(source, /learningState\s*\.\s*(mastery|confidence)|finalLearningState\s*\.\s*(mastery|confidence)/);
assert.match(source, /role="progressbar"/);
const { LearningCardMobilePanel } = await import("../components/learning/learning-card-v1.tsx");
const payload = { kind: "learning_card_v2", title: "Titre", coreIdea: "Idée entière", explanation: "Explication entière", context: "Contexte entier", whyItMatters: "Pourquoi entier", body: "Idée entière", keyPoints: ["Un", "Deux", "Trois"], misconception: { claim: "Idée reçue", correction: "Correction entière" }, memoryHook: "Mémo entier" } as const;
for (const panel of [1, 2, 3] as const) {
  const html = renderToStaticMarkup(React.createElement(LearningCardMobilePanel, { payload: { ...payload, keyPoints: [...payload.keyPoints] }, panel }));
  assert.equal((html.match(/bg-primary text-primary-foreground/g) ?? []).length, 1, "One primary action per visible panel");
  assert.doesNotMatch(html, /<img|<image|<iframe/);
  assert.match(html, /<details/);
  assert.doesNotMatch(html, /<details[^>]* open/);
  assert.ok(html.includes(payload.explanation) && html.includes(payload.context));
}
for (const target of [path, "components/learning/learning-card-v1.tsx", "app/missions/[missionId]/page.tsx"]) {
  assert.doesNotMatch(read(target), /dangerouslySetInnerHTML|window.innerWidth|https?:\/\/|<img|<image/);
}
assert.match(read("components/learning/learning-card-v1.tsx"), /md:hidden/);
assert.match(read("app/missions/[missionId]/page.tsx"), /max-w-\[860px\]/);
assert.match(read("app/globals.css"), /min-height: 44px/);
console.log("Mission Design V1: exact actions, endpoints, four roles, complete V1/V2 learning, accessible answers and feedback, one primary panel action, responsive local surfaces PASS");

assert.match(source, /mission-focus-header/);
assert.match(source, /mission-stepper/);
assert.match(source, /Étape \{currentIndex \+ 1\} sur \{steps.length\}/);
assert.match(read("app/missions/layout.tsx"), /ProductNavigationV1 mode="desktop-only"/);
assert.match(read("app/missions/layout.tsx"), /lg:pl-\[232px\]/);
assert.match(read("app/missions/layout.tsx"), /Suspense fallback=\{<SidebarPlayerSummarySkeletonV1/);
assert.doesNotMatch(read("app/missions/layout.tsx"), /PRODUCT_DESTINATIONS|useEffect|innerWidth/);
