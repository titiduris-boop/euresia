import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import ts from "typescript";

const files = [
  "components/auth/premium-auth-shell-v1.tsx",
  "components/anonymous-start-form-v1.tsx",
  "components/secure-profile-form-v1.tsx",
  "app/start/page.tsx",
  "app/(premium-auth)/auth/secure-profile/page.tsx",
  "app/protected/profile/page.tsx",
  "lib/auth/anonymous-operations-v1.ts",
] as const;

const source = (path: string) => readFileSync(path, "utf8");

// Exercise the actual TypeScript parser for each changed surface.
for (const path of files) {
  const transpiled = ts.transpileModule(source(path), {
    fileName: path,
    reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ES2022 },
  });
  assert.equal((transpiled.diagnostics ?? []).filter(d => d.category === ts.DiagnosticCategory.Error).length, 0, path + ": malformed TypeScript or JSX");
}

const ui = source("components/secure-profile-form-v1.tsx");
assert.match(ui, /autoComplete="one-time-code"/);
assert.match(ui, /inputMode="numeric"/);
assert.match(ui, /pattern="\[0-9\]\{6,8\}"/);
assert.match(ui, /maxLength=\{8\}/);
assert.match(ui, /minLength=\{6\}/);
assert.match(ui, /replace\(\/\\D\/g, ""\)/);
assert.match(ui, /Ton profil|progression/);
assert.doesNotMatch(ui, /pattern="\[0-9\]\{6\}"/);

const verifier = source("lib/auth/anonymous-operations-v1.ts");
assert.match(verifier, /if \(!\/\^\\d\{6,8\}\$\/.test\(token\)\)/);
assert.match(verifier, /type: "email_change"/);
assert.match(verifier, /verifiedUser\?\.id !== expectedUserId/);
assert.match(verifier, /user\?\.id !== expectedUserId/);

for (const path of ["app/start/page.tsx", "app/(premium-auth)/auth/secure-profile/page.tsx"]) {
  assert.match(source(path), /PremiumAuthShellV1/);
}
// Regression: the legacy /auth layout constrains children to max-w-sm and
// would force the desktop premium grid into a ~384px column.
assert.equal(existsSync("app/auth/secure-profile/page.tsx"), false, "secure-profile must not inherit legacy auth/layout.tsx");
assert.equal(existsSync("app/(premium-auth)/auth/secure-profile/page.tsx"), true, "public /auth/secure-profile route must be preserved");
assert.match(source("app/auth/layout.tsx"), /max-w-sm/, "login and sign-up must keep their original auth layout");
assert.match(source("components/auth/premium-auth-shell-v1.tsx"), /lg:grid-cols/);
assert.match(source("components/anonymous-start-form-v1.tsx"), /Commencer à jouer/);
assert.match(source("app/protected/profile/page.tsx"), /Sécuriser ma progression/);

console.log("PASS premium anonymous onboarding and secure-profile UI, flexible 6-8 digit OTP constraints, UUID invariants and layout parsing");
