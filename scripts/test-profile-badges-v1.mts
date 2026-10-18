import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import "./player-progression-test-runtime.mts";
import nextConfig from "../next.config.ts";
import {canonicalPlayerUrlV1} from "../lib/routes/player-urls-v1.ts";

registerHooks({ resolve(specifier, context, next) {
  if (specifier === "next/image") return { url: pathToFileURL(`${process.cwd()}/scripts/test-image-component-v1.mts`).href, shortCircuit: true };
  return next(specifier, context);
} });

const model = await import("../lib/profile/profile-presentation-v1.ts");
const zero = { completedExpressSessions: 0, totalKnown: 0, longestStreak: 0, level: 1, bestGlobalRating: null, completedDuels: 0, wonDuels: 0 };
const testCases = [
  ["first-session", "completedExpressSessions", 0, 1], ["knowledge-10", "totalKnown", 9, 10],
  ["knowledge-25", "totalKnown", 24, 25], ["knowledge-50", "totalKnown", 49, 50],
  ["streak-3", "longestStreak", 2, 3], ["streak-7", "longestStreak", 6, 7],
  ["level-5", "level", 4, 5], ["culture-score-500", "bestGlobalRating", 499.99, 500],
  ["duel-1", "completedDuels", 0, 1], ["duel-wins-3", "wonDuels", 2, 3],
] as const;
assert.equal(model.PROFILE_BADGE_DEFINITIONS_V1.length, 10);
assert.deepEqual(model.PROFILE_BADGE_DEFINITIONS_V1.map(b => b.key), testCases.map(c => c[0]));
for (const [key, field, before, at] of testCases) {
  const locked = { ...zero, [field]: before };
  const unlocked = { ...zero, [field]: at };
  assert.equal(model.buildProfileBadgesV1(locked).find(b => b.key === key)?.unlocked, false, `${key}: below threshold`);
  assert.equal(model.buildProfileBadgesV1(unlocked).find(b => b.key === key)?.unlocked, true, `${key}: threshold`);
}
const historicalStreak = model.buildProfileBadgesV1({ ...zero, longestStreak: 7 });
assert.equal(historicalStreak.find(b => b.key === "streak-3")?.unlocked, true);
assert.equal(historicalStreak.find(b => b.key === "streak-7")?.unlocked, true);
assert.equal(model.buildProfileBadgesV1({ ...zero, bestGlobalRating: 500 }).find(b => b.key === "culture-score-500")?.unlocked, true);
const permanentExample = model.buildProfileOverviewV1({ username: "JoueurTest", cultureScore: 300, currentStreak: 0,
  xp: { level: 1, totalXp: 0, currentLevelXp: 0, nextLevelXp: 100, progress: 0 }, totalKnown: 0, leagueRank: null, friends: 0,
  facts: { completedExpressSessions: 0, bestGlobalRating: 500, completedDuels: 0, wonDuels: 0, longestStreak: 7 } });
assert.equal(permanentExample.badges.find(b => b.key === "streak-3")?.unlocked, true);
assert.equal(permanentExample.badges.find(b => b.key === "streak-7")?.unlocked, true);
assert.equal(permanentExample.badges.find(b => b.key === "culture-score-500")?.unlocked, true);

for (const badge of model.PROFILE_BADGE_DEFINITIONS_V1) {
  assert.ok(badge.asset.startsWith("/brand/badges/profile-v1/"));
  assert.ok(existsSync(`public${badge.asset}`), `missing asset ${badge.asset}`);
}
assert.equal(new Set(model.PROFILE_BADGE_DEFINITIONS_V1.map(b => b.asset)).size, 10);

const { ProfileOverviewV1 } = await import("../components/profile/profile-overview-v1.tsx");
const profile = model.buildProfileOverviewV1({ username: "TitouanP1313", cultureScore: 520, currentStreak: 2,
  xp: { level: 6, totalXp: 1840, currentLevelXp: 1500, nextLevelXp: 2100, progress: 340 / 600 }, totalKnown: 37, leagueRank: 4, friends: 3,
  facts: { completedExpressSessions: 8, bestGlobalRating: 417, completedDuels: 12, wonDuels: 2, longestStreak: 4 } });
const html = renderToStaticMarkup(React.createElement(ProfileOverviewV1, { profile }));
assert.equal((html.match(/data-badge-key=/g) ?? []).length, 10);
assert.match(html, /6 \/ 10 débloqués/);
assert.match(html, /grayscale saturate-0 opacity-35/);
assert.match(html, /Débloqué/); assert.match(html, /Verrouillé/);
assert.match(html, /1 840 \/ 2 100 XP|1 840 \/ 2 100 XP/);
assert.match(html, /Score de culture/); assert.match(html, /520/);
assert.match(html, /aria-valuemin=/); assert.match(html, /aria-valuemax=/); assert.match(html, /aria-valuenow=/);
assert.equal(profile.badges.filter(b => !b.unlocked).length, 4);
assert.deepEqual(profile.badges.filter(b => !b.unlocked).map(b => [b.key, b.progressLabel]), [
  ["knowledge-50", "37 / 50 connaissances"], ["streak-7", "Record : 4 / 7 jours"],
  ["culture-score-500", "Meilleur score : 417 / 500"], ["duel-wins-3", "2 / 3 victoires"],
]);

const navSource = readFileSync("components/product-navigation-v1.tsx", "utf8");
assert.match(navSource, /PRODUCT_DESTINATIONS_V1 = \[/);
assert.match(navSource, /href: "\/jeu\/profil", label: "Profil"/);
assert.deepEqual([...navSource.matchAll(/label: "([^"]+)"/g)].map(match => match[1]).slice(0, 6), ["Accueil", "Mon cerveau", "Savoirs", "Profil", "Ligue", "Social"]);
assert.doesNotMatch(navSource, /href: "\/protected\/profile"/);
assert.match(readFileSync("components/app-user-menu.tsx", "utf8"), /href="\/jeu\/profil"[^>]*><User[^>]*\/>Mon profil/);
assert.match(readFileSync("components/navigation/sidebar-player-summary-v1.tsx", "utf8"), /href="\/jeu\/profil"/);
// The URL cleanup in e0ab91a changed public links, while retaining the private
// page tree. Verify both directions rather than accepting either path loosely.
assert.equal(canonicalPlayerUrlV1("/protected/profile"), "/jeu/profil");
const redirects = await nextConfig.redirects!();
assert.ok(redirects.some(r => r.source === "/protected/profile/:path*" && r.destination === "/jeu/profil/:path*" && r.permanent));
const rewrites = await nextConfig.rewrites!();
assert.ok(Array.isArray(rewrites));
assert.ok(rewrites.some(r => r.source === "/jeu/profil/:path*" && r.destination === "/protected/profile/:path*"));
assert.ok(existsSync("app/protected/profile/page.tsx"));
const migration = readFileSync("supabase/migrations/20261007100000_profile_achievement_facts_v1.sql", "utf8");
assert.match(migration, /security definer[\s\S]*set search_path = ''/i);
assert.match(migration, /revoke all on function public\.get_profile_achievement_facts_v1\(uuid\) from public, anon, authenticated/i);
assert.match(migration, /grant execute on function public\.get_profile_achievement_facts_v1\(uuid\) to service_role/i);
assert.match(migration, /session_type = 'express' and status = 'completed'/);
assert.match(migration, /max\(rating\)[\s\S]*rating_scope = 'global'/);
assert.match(migration, /where status = 'completed'[\s\S]*p_user_id in \(challenger_id, opponent_id\)/);
assert.match(migration, /challenger_id = p_user_id[\s\S]*\) >[\s\S]*user_id = d\.opponent_id/);
assert.match(migration, /opponent_id = p_user_id[\s\S]*\) >[\s\S]*user_id = d\.challenger_id/);
console.log("PASS profile badges: ten ordered assets, exact thresholds, historical permanence, sample mixed state, progress accessibility, private route links and unchanged main navigation");
