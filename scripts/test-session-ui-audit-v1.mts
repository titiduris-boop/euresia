import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
const root = new URL("../", import.meta.url);
registerHooks({
  resolve(specifier, context, nextResolve) {
    const url = specifier.startsWith("@/") ? new URL(specifier.slice(2), root) : specifier.startsWith(".") ? new URL(specifier, context.parentURL) : null;
    if (url && !existsSync(fileURLToPath(url))) {
      for (const extension of [".ts", ".tsx"]) if (existsSync(fileURLToPath(url) + extension)) return { url: pathToFileURL(fileURLToPath(url) + extension).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith(".tsx")) return { format: "module", source: ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext } }).outputText, shortCircuit: true };
    return nextLoad(url, context);
  },
});
const { ExpressSessionSummary } = await import("../components/express-session-summary.tsx");
const { ExpressMissionContext } = await import("../components/express-mission-context.tsx");
const sentinel = "00000000-0000-0000-0000-000000000001";
const html = renderToStaticMarkup(React.createElement(ExpressSessionSummary, { missions: [{ position: 1, intention: "discovery", title: "Les volcans", correctAnswers: 2, totalAnswers: 3, id: sentinel, selectionReason: "review_due" }] as never }));
assert.match(html, /Les volcans/);
assert.match(html, /Découverte/);
assert.ok(!html.includes(sentinel) && !html.includes("review_due"));
const context = renderToStaticMarkup(React.createElement(ExpressMissionContext, { context: { position: 2, totalSlots: 3, intention: "surprise", id: sentinel } as never }));
assert.match(context, /Mission 2 sur 3/);
assert.match(context, /Surprise/);
assert.ok(!context.includes(sentinel));
// Audit the full JSX trees, including states not reached by server rendering.
const technical = /\b(missionRunId|selectionReason|selection_reason|priorityScore|candidateCount|engineVersion|targetDifficulty)\b|\.id\b/;
function visible(expression: ts.Expression, file: ts.SourceFile) {
  if (ts.isParenthesizedExpression(expression)) { visible(expression.expression, file); return; }
  if (ts.isConditionalExpression(expression)) { visible(expression.whenTrue, file); visible(expression.whenFalse, file); return; }
  if (ts.isBinaryExpression(expression) && [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(expression.operatorToken.kind)) { visible(expression.right, file); return; }
  if (ts.isCallExpression(expression) || ts.isJsxElement(expression) || ts.isJsxSelfClosingElement(expression) || ts.isJsxFragment(expression)) return;
  assert.ok(!technical.test(expression.getText(file)), `${file.fileName}: technical value rendered as text`);
}
for (const directory of ["app", "components", "lib"]) {
  for (const relative of readdirSync(new URL(`${directory}/`, root), { recursive: true })) {
    if (!/\.(ts|tsx)$/.test(String(relative))) continue;
    const path = `${directory}/${relative}`;
    const source = readFileSync(new URL(path, root), "utf8");
    assert.doesNotMatch(source, /console\.log\s*\(/, `${path}: development log`);
    const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
    const visit = (node: ts.Node) => {
      if (ts.isJsxText(node)) assert.doesNotMatch(node.text, /Run ID|Slot ID|\bdebug\b|\btemporary\b|\bTODO\b|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, `${path}: visible debug text`);
      if (ts.isJsxExpression(node) && node.expression && !ts.isJsxAttribute(node.parent)) visible(node.expression, file);
      ts.forEachChild(node, visit);
    };
    visit(file);
  }
}
console.log("✅ Rendered summary/context and full app/components/lib audit: no visible technical IDs/debug, no console.log");
