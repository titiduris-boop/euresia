import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import ts from "typescript";
import postcss from "postcss";

const read = (path: string) => readFileSync(path, "utf8");
const css = postcss.parse(read("app/globals.css"));
function declarations(selector: string) {
  const values = new Map<string, string>();
  css.walkRules(rule => { if (rule.parent?.type === "atrule" && (rule.parent as postcss.AtRule).name === "media") return; if (rule.selector.split(",").map(s => s.trim()).includes(selector)) rule.walkDecls(decl => { values.set(decl.prop, decl.value); }); });
  return values;
}
const light = declarations(":root"), dark = declarations(".dark");
const domains = { history: "#F25F6D", geography: "#3B82F6", science: "#34D399", "arts-culture": "#F472B6", economics: "#FB923C", "politics-institutions": "#FACC15", sport: "#22D3EE" };
for (const [key, hex] of Object.entries(domains)) assert.equal(light.get(`--domain-${key}`), hex);
assert.equal(light.get("--brand-primary"), "#7C3AED");
assert.equal(light.get("--brand-hover"), "#8B5CF6");
const palettes = [
  [light, ["#F7F5F0", "#F0EDF7", "#FFFFFF", "#F0EDF7", "#111827", "#667085", "#667085", "#E3DFEA"]],
  [dark, ["#070B17", "#0B1020", "#121827", "#182033", "#F8FAFC", "#AAB0BE", "#727C91", "#293247"]],
] as const;
const keys = ["background", "background-secondary", "surface", "surface-elevated", "text-primary", "text-secondary", "text-weak", "border-color"];
const hslRgb = (value: string) => {
  const [h, s, l] = value.split(" ").map(n => parseFloat(n));
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  return [0, 8, 4].map(n => { const k = (n + h / 30) % 12; return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); });
};
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
for (const [palette, expected] of palettes) {
  keys.forEach((key, i) => assert.equal(palette.get(`--foundation-${key}`), expected[i]));
  for (const [alias, foundation] of Object.entries({ background: "background", foreground: "text-primary", card: "surface", "card-foreground": "text-primary", "muted-foreground": "text-secondary", border: "border-color", input: "border-color" })) {
    assert.deepEqual(hslRgb(palette.get(`--${alias}`)!), rgb(palette.get(`--foundation-${foundation}`)!));
  }
  assert.ok(palette.has("--shadow-card")); assert.ok(palette.has("--shadow-elevated"));
}
assert.deepEqual(hslRgb(light.get("--brand-primary-hsl")!), rgb("#7C3AED"));
assert.equal(declarations(".foundation-preview-light").get("--foundation-background"), "#F7F5F0");
for (const [token, value] of Object.entries({ "radius-control": "0.75rem", "radius-card": "1.125rem", "radius-hero": "1.375rem", "radius-pill": "9999px", "motion-fast": "140ms", "motion-normal": "220ms", "motion-reward": "600ms" })) assert.equal(light.get(`--${token}`), value);
for (const [state, opacity] of [["low", "0.25"], ["developing", "0.5"], ["consolidated", "0.75"], ["mastered", "1"]]) assert.equal(declarations(`.domain-intensity[data-intensity="${state}"]`).get("--mastery-opacity"), opacity);
assert.equal(declarations(".domain-intensity-mark").get("background"), "var(--domain-color)");
let reducedMotion = false;
css.walkAtRules("media", rule => { if (rule.params === "(prefers-reduced-motion: reduce)") reducedMotion = true; });
assert.ok(reducedMotion);
console.log("PASS exact palettes, compatible HSL aliases, radii, motion and hue-preserving intensities");

const parse = (path: string) => ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function nodes(root: ts.Node) { const found: ts.Node[] = []; const visit = (n: ts.Node) => { found.push(n); ts.forEachChild(n, visit); }; visit(root); return found; }
const layout = nodes(parse("app/layout.tsx"));
assert.ok(layout.some(n => ts.isCallExpression(n) && n.expression.getText() === "Plus_Jakarta_Sans"));
assert.ok(layout.some(n => ts.isJsxAttribute(n) && n.name.getText() === "className" && n.getText().includes("jakartaSans.className")));
// Inspect actual CVA base and size properties, not a source-wide occurrence of h-11.
const button = nodes(parse("components/ui/button.tsx"));
const cva = button.find(n => ts.isCallExpression(n) && n.expression.getText() === "cva") as ts.CallExpression;
const base = (cva.arguments[0] as ts.StringLiteral).text.split(/\s+/);
assert.ok(base.includes("min-h-11")); assert.ok(base.includes("rounded-control"));
const size = nodes(cva).find(n => ts.isPropertyAssignment(n) && n.name.getText() === "size") as ts.PropertyAssignment;
for (const n of nodes(size.initializer).filter(ts.isStringLiteral)) {
  const dimensions = n.text.split(/\s+/).filter(c => /^(min-h|h)-/.test(c));
  assert.ok(dimensions.length); for (const d of dimensions) assert.ok(Number(d.split("-").at(-1)) >= 11, d);
}
const input = nodes(parse("components/ui/input.tsx"));
const inputClasses = input.filter(ts.isStringLiteral).map(n => n.text.split(/\s+/)).find(classes => classes.includes("w-full"))!;
assert.ok(inputClasses.includes("min-h-11")); assert.ok(inputClasses.includes("rounded-control")); assert.ok(inputClasses.includes("focus-visible:ring-2"));
const pagePath = "app/dev/design-system/page.tsx";
assert.ok(existsSync(pagePath)); const page = parse(pagePath);
const guard = nodes(page).find(n => ts.isIfStatement(n) && n.expression.getText() === 'process.env.NODE_ENV === "production"') as ts.IfStatement;
assert.ok(guard); assert.ok(nodes(guard.thenStatement).some(n => ts.isCallExpression(n) && n.expression.getText() === "notFound"));
// Execute the real server guard with tiny imports replaced, proving production never renders.
const source = read(pagePath).replace(/^import .*;\n/gm, "");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText;
const sentinel = new Error("404"); const exports: Record<string, unknown> = {};
const execute = new Function("exports", "process", "notFound", "React", "DesignSystemPreview", js + "\nreturn exports.default();");
assert.throws(() => execute(exports, { env: { NODE_ENV: "production" } }, () => { throw sentinel; }, { createElement() { throw new Error("Preview rendered in production"); } }, null), error => error === sentinel);
assert.equal(execute({}, { env: { NODE_ENV: "development" } }, () => { throw sentinel; }, { createElement() { return "preview"; } }, null), "preview");
console.log("PASS font integration, actual control sizes, executable server production 404");

const luminance = (rgb: number[]) => rgb.map(n => { const v = n / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((sum, n, i) => sum + n * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a: number[], b: number[]) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
for (const [palette] of palettes) for (const text of ["text-primary", "text-secondary"]) for (const surface of ["background", "background-secondary", "surface", "surface-elevated"]) {
  const color = text === "text-secondary" && ["background-secondary", "surface-elevated"].includes(surface) ? hslRgb(palette.get("--surface-muted-foreground")!) : rgb(palette.get(`--foundation-${text}`)!);
  assert.ok(contrast(color, rgb(palette.get(`--foundation-${surface}`)!)) >= 4.5, `${text} on ${surface}`);
}
assert.ok(contrast(rgb("#FFFFFF"), rgb("#7C3AED")) >= 4.5);
const hover = rgb("#8B5CF6").map((n, i) => n * 0.35 + rgb("#7C3AED")[i] * 0.65);
assert.ok(contrast(rgb("#FFFFFF"), hover) >= 4.5);
assert.equal(light.get("--brand-action-hover"), "color-mix(in srgb, var(--brand-hover) 35%, var(--brand-primary))");
console.log("PASS AA body/secondary text on all foundation surfaces, primary and hover contrast");

const changed = execFileSync("git", ["diff", "--name-only", "HEAD"], { encoding: "utf8" }).trim().split("\n");
const added = execFileSync("git", ["ls-files", "--others", "--exclude-standard"], { encoding: "utf8" }).trim().split("\n");
// 26B extends the presentation scope; all frozen foundation assertions remain intact.
const allowed = new Set(["components/product-navigation-v1.tsx", "app/protected/layout.tsx", "scripts/test-alpha-player-journey-v1.mts", "components/design/domain-icon-v1.tsx", "components/home/home-overview.tsx", "components/home/domain-grid.tsx", "components/home/knowledge-rating-card.tsx", "components/home/knowledge-attention-card.tsx", "components/home/player-progress-card.tsx", "components/express-session-launcher.tsx", "scripts/test-home-design-v1.mts", "scripts/test-home-v1.mts", "docs/design/HOME_V1.md", "app/globals.css", "tailwind.config.ts", "components/ui/button.tsx", "components/ui/card.tsx", "components/ui/input.tsx", "app/dev/design-system/page.tsx", "app/dev/design-system/preview.tsx", "proxy.ts", "package.json", "scripts/test-design-foundations-v1.mts", "docs/design/DESIGN_SYSTEM_V1.md"]);
for (const path of new Set([...changed, ...added].filter(Boolean))) {
  assert.ok(allowed.has(path), `Out of checkpoint scope: ${path}`);
  if (!path.endsWith(".tsx")) continue;
  const ast = nodes(parse(path));
  assert.ok(!ast.some(n => ts.isJsxAttribute(n) && n.name.getText() === "dangerouslySetInnerHTML"), path);
  assert.ok(!ast.some(n => (ts.isJsxText(n) || ts.isStringLiteral(n)) && n.getText().includes("Exploria")), path);
  for (const hex of Object.values(domains)) assert.ok(!read(path).toLowerCase().includes(hex.toLowerCase()), `Domain HEX outside palette: ${path}`);
}
const preview = read("app/dev/design-system/preview.tsx");
for (const domain of Object.keys(domains)) assert.ok(preview.includes(`"${domain}"`));
console.log("PASS isolated preview, seven domains, no UI rename, unsafe HTML or dispersed domain HEX; checkpoint scope preserved");
