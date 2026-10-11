import assert from "node:assert/strict";
import { isPublicEntryPathV1 } from "../lib/auth/public-path-policy-v1.ts";
const publicPaths = ["/", "/start", "/auth/login", "/auth/sign-up", "/auth/continue", "/mentions-legales", "/confidentialite"];
const protectedPaths = ["/protected", "/protected/duels", "/protected/profile", "/api/attempts", "/api/onboarding", "/auth", "/mentions-legales/admin", "/confidentialite/private", "/mentions-legales-archive", "/confidentialite-copy"];
for (const path of publicPaths) assert.equal(isPublicEntryPathV1(path), true, path + " must be public");
for (const path of protectedPaths) assert.equal(isPublicEntryPathV1(path), false, path + " must be protected");
console.log("Public route tests passed: " + publicPaths.length + " public, " + protectedPaths.length + " protected.");
