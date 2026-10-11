import assert from "node:assert/strict";
import config from "../next.config.ts";
import { PLAYER_ROUTE_ALIASES_V1, canonicalPlayerUrlV1, isPlayerUrlV1, PLAYER_HOME_URL_V1 } from "../lib/routes/player-urls-v1.ts";
import { safeInternalDestination, destinationForEntryV1 } from "../lib/auth/routing-v1.ts";

assert.equal(PLAYER_HOME_URL_V1, "/jeu");
assert.equal(PLAYER_ROUTE_ALIASES_V1.length, 15);
const redirects = await config.redirects?.() ?? [];
const rewrites = await config.rewrites?.() ?? [];
assert.ok(Array.isArray(rewrites));
for (const [legacy, canonical] of PLAYER_ROUTE_ALIASES_V1) {
  assert.equal(canonicalPlayerUrlV1(legacy), canonical);
  assert.equal(canonicalPlayerUrlV1(legacy + "/detail"), canonical + "/detail");
  assert.equal(safeInternalDestination(legacy), canonical);
  assert.equal(safeInternalDestination(canonical), canonical);
  assert.ok(redirects.some(x => x.source === legacy + "/:path*" && x.destination === canonical + "/:path*" && x.permanent));
  assert.ok(rewrites.some(x => x.source === canonical + "/:path*" && x.destination === legacy + "/:path*"));
}
for (const candidate of [undefined, null, "", "//evil.com", "https://evil.com", "/jeu/../auth", "/jeu/%2f", "/jeu?next=/auth/login", "/protected/../auth/login", "/auth/login", "/jeu\\profile"]) {
  assert.equal(safeInternalDestination(candidate), "/jeu");
}
for (const path of ["/jeu", "/jeu/cerveau", "/jeu/profil/analyse/resultat", "/jeu/savoirs/entrainement/history/theme/slug"]) {
  assert.equal(isPlayerUrlV1(path), true);
  assert.equal(safeInternalDestination(path), path);
}
const complete = { authenticated:true, username:"player", onboarding:true, diagnostic:true };
assert.equal(destinationForEntryV1(complete), "/jeu");
assert.equal(destinationForEntryV1(complete, "/protected/league"), "/jeu/ligue");
assert.equal(destinationForEntryV1({ ...complete, authenticated:false }, "/jeu/defi-du-jour"), "/auth/login?next=%2Fjeu%2Fdefi-du-jour");
console.log("Canonical French player URLs, old bookmarks, rewrites and authentication guards: OK");
