// No remote queries. The public catalogue cache must never store user data.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (path: string) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const source = read("lib/learning/public-session-catalog-v1.ts");
const candidates = read("lib/learning/session-candidates-v1.ts");
const service = read("lib/learning/session-service-v1.ts");
const start = read("app/api/mission-runs/start/route.ts");
const express = read("app/api/sessions/express-v1/route.ts");
const page = read("app/missions/[missionId]/page.tsx");

assert.match(source, /"use cache"/);
assert.match(source, /cacheLife\(\{ stale: 60, revalidate: 300, expire: 900 \}\)/);
assert.match(source, /loadActiveReleaseIdV3\(admin\)/, "Every new plan checks active release before cache lookup");
assert.match(source, /loadSelectionCatalogV3\(createAdminClient\(\), \{ releaseId \}\)/);
assert.match(source, /catalog\.interactions\.size !== 900/, "The versioned 900-question catalogue must be complete");
assert.match(source, /loadPublicEditorialBaseV1/, "Public-only editorial rows share a cache");
assert.match(source, /return fetchPublicEditorialBaseV1\(admin\)/, "Legacy and non-versioned fixtures remain uncached");
assert.doesNotMatch(source, /user_id|auth\.getUser|raw_user_meta_data|solution_payload|attempts|v411_presentation_id/,
  "Never persist player identities, private answers or receipts in the public cache");
assert.match(candidates, /const publicBase = await loadPublicEditorialBaseV1\(admin, catalog\?\.releaseId\)/);
assert.match(candidates, /user_knowledge_states/, "Mastery remains player-scoped and read fresh");
assert.match(candidates, /user_domain_ratings/, "Player ratings remain private and fresh");
assert.match(candidates, /attempts/, "Player history remains outside cache");
assert.match(candidates, /if \(catalog && selectionReleaseId && catalog\.releaseId !== selectionReleaseId\)/,
  "Pinned release mismatch remains fail-closed");
assert.match(service, /loadSessionSelectionCatalogV3\(admin\)/);
assert.match(service, /const catalogAndCandidates = \(async \(\) => \{/);
assert.match(service, /loadGlobalRating\(\{ admin, userId \}\)/);
assert.match(service, /onTiming\?\.\("catalog"/);
assert.match(express, /Server-Timing/);
assert.match(start, /loadSessionSelectionCatalogV3\(admin\)/);
assert.match(page, /mission-page;gate=/);
console.log("PASS PUBLIC SESSION CACHE: release-pinned 900 questions, public 300-mission metadata only, fresh private facts, legacy fallback and request timings");
