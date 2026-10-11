#!/usr/bin/env node
/**
 * Conservative, read-only reachability audit.
 * "Candidate" means needs human review; it NEVER means safe to delete.
 */
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const root = process.cwd();
const roots = ["app", "components", "lib", "scripts"];
const extensions = [".ts", ".tsx", ".js", ".jsx", ".mts", ".mjs", ".cts", ".cjs"];
const files = [];
function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(abs);
    else if (entry.isFile() && extensions.some(ext => abs.endsWith(ext))) {
      files.push(path.relative(root, abs).replaceAll(path.sep, "/"));
    }
  }
}
for (const folder of roots) walk(path.join(root, folder));
for (const file of ["proxy.ts", "middleware.ts", "next.config.ts", "tailwind.config.ts", "postcss.config.mjs"]) {
  if (fs.existsSync(path.join(root, file))) files.push(file);
}
files.sort();
const all = new Set(files);
const inbound = new Map(files.map(file => [file, new Set()]));
const outbound = new Map(files.map(file => [file, new Set()]));
const dynamicExpressions = [];
const unresolved = [];
const sources = new Map();

function findLocalImport(owner, spec) {
  if (!(spec.startsWith("@/") || spec.startsWith("./") || spec.startsWith("../"))) return null;
  const absolute = spec.startsWith("@/")
    ? path.resolve(root, spec.slice(2))
    : path.resolve(root, path.dirname(owner), spec);
  const candidate = path.relative(root, absolute).replaceAll(path.sep, "/");
  if (candidate.startsWith("../") || path.isAbsolute(candidate)) return null;
  const noJs = candidate.replace(/\.(m?js|cjs|jsx)$/, "");
  const probes = [candidate, noJs, ...extensions.flatMap(ext => [candidate + ext, noJs + ext, candidate + "/index" + ext])];
  return probes.find(p => all.has(p)) ?? { missing: candidate };
}
for (const owner of files) {
  const body = fs.readFileSync(path.join(root, owner), "utf8");
  sources.set(owner, body);
  const scriptKind = owner.endsWith(".tsx") || owner.endsWith(".jsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const ast = ts.createSourceFile(owner, body, ts.ScriptTarget.Latest, true, scriptKind);
  const specs = new Set();
  const collect = node => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
        node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)) specs.add(node.moduleSpecifier.text);
    if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference) &&
        node.moduleReference.expression && ts.isStringLiteralLike(node.moduleReference.expression)) {
      specs.add(node.moduleReference.expression.text);
    }
    if (ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
         (ts.isIdentifier(node.expression) && node.expression.text === "require"))) {
      if (node.arguments.length === 1 && ts.isStringLiteralLike(node.arguments[0])) {
        specs.add(node.arguments[0].text);
      } else if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        dynamicExpressions.push(owner);
      }
    }
    ts.forEachChild(node, collect);
  };
  collect(ast);
  for (const spec of specs) {
    if (/\.(css|scss|sass|less|json|png|jpg|jpeg|svg|webp|woff2?)(\?.*)?$/.test(spec)) continue;
    const resolved = findLocalImport(owner, spec);
    if (!resolved) continue;
    if (typeof resolved === "object") {
      unresolved.push({ from: owner, import: spec });
    } else {
      inbound.get(resolved).add(owner);
      outbound.get(owner).add(resolved);
    }
  }
}
const nextEntries = /(^|\/)(page|layout|route|loading|error|global-error|not-found|default|template|sitemap|robots|manifest|opengraph-image|twitter-image|icon|apple-icon)\.(tsx?|jsx?)$/;
const appEntrypoints = files.filter(file =>
  (file.startsWith("app/") && nextEntries.test(file)) ||
  ["proxy.ts", "middleware.ts", "next.config.ts"].includes(file));
const scriptEntrypoints = files.filter(file => /^scripts\/[^/]+\.(mjs|mts|js|ts)$/.test(file));
function reachable(starts) {
  const seen = new Set(starts);
  const queue = [...starts];
  for (let i = 0; i < queue.length; i++) {
    for (const dependency of outbound.get(queue[i]) ?? []) {
      if (!seen.has(dependency)) {
        seen.add(dependency);
        queue.push(dependency);
      }
    }
  }
  return seen;
}
const fromApp = reachable(appEntrypoints);
const fromAny = reachable([...appEntrypoints, ...scriptEntrypoints]);
const candidateFiles = files.filter(file =>
  (file.startsWith("components/") || file.startsWith("lib/")) && !fromAny.has(file));
function stringReferences(target) {
  const base = path.basename(target).replace(/\.(tsx?|jsx?|mjs|mts)$/, "");
  return [...sources].filter(([file, body]) =>
    file.startsWith("scripts/") && (body.includes(target) || body.includes(base)))
    .map(([file]) => file);
}
const appOnlyMissing = files.filter(file => file.startsWith("app/") && !fromApp.has(file));
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const workflows = fs.existsSync(".github/workflows")
  ? fs.readdirSync(".github/workflows").filter(x => /\.ya?ml$/.test(x))
      .map(x => fs.readFileSync(path.join(".github/workflows", x), "utf8")).join("\n") : "";
const declared = JSON.stringify(pkg.scripts ?? {}) + "\n" + workflows;
const scriptsNotDeclared = scriptEntrypoints.filter(file =>
  !declared.includes(file) && inbound.get(file).size === 0);
const report = {
  note: "Read-only static analysis. Candidates are NOT safe-to-delete findings. Script string references may be fixtures or assertions. Runtime conventions, generated paths and dynamic lookups can still be missed.",
  sourceFiles: files.length,
  appEntrypoints: appEntrypoints.length,
  scriptEntrypoints: scriptEntrypoints.length,
  reachableFromApp: fromApp.size,
  reachableIncludingScripts: fromAny.size,
  candidateFiles: candidateFiles.map(file => ({ file, inboundReferences: inbound.get(file).size, referencedByScriptsAsText: stringReferences(file) })),
  appFilesNotStaticallyReachable: appOnlyMissing,
  scriptsNotReferencedByNpmOrWorkflow: scriptsNotDeclared,
  unresolvedRelativeOrAliasImports: unresolved,
  nonliteralDynamicImports: [...new Set(dynamicExpressions)],
};
if (process.argv.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log("Eurésia — read-only static code reachability");
  for (const field of ["sourceFiles", "appEntrypoints", "scriptEntrypoints", "reachableFromApp", "reachableIncludingScripts"]) {
    console.log(field + ": " + report[field]);
  }
  for (const field of ["candidateFiles", "appFilesNotStaticallyReachable", "scriptsNotReferencedByNpmOrWorkflow", "unresolvedRelativeOrAliasImports", "nonliteralDynamicImports"]) {
    console.log("\n" + field + " (" + report[field].length + ") — REVIEW ONLY:");
    for (const item of report[field]) console.log("  " + (typeof item === "string" ? item : JSON.stringify(item)));
  }
}
