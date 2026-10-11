/**
 * Public, user-facing routes. Internal Next.js pages remain under app/protected
 * until a later architectural refactor. Keep longest routes first so aliases
 * always win over their parent segments.
 */
export const PLAYER_ROUTE_ALIASES_V1 = [
  ["/protected/daily-challenge/leaderboard", "/jeu/defi-du-jour/classement"],
  ["/protected/profile/analysis/result", "/jeu/profil/analyse/resultat"],
  ["/protected/knowledge/train", "/jeu/savoirs/entrainement"],
  ["/protected/profile/analysis", "/jeu/profil/analyse"],
  ["/protected/daily-challenge", "/jeu/defi-du-jour"],
  ["/protected/progression", "/jeu/progression"],
  ["/protected/knowledge", "/jeu/savoirs"],
  ["/protected/friends", "/jeu/amis"],
  ["/protected/profile", "/jeu/profil"],
  ["/protected/social", "/jeu/communaute"],
  ["/protected/review", "/jeu/revisions"],
  ["/protected/league", "/jeu/ligue"],
  ["/protected/brain", "/jeu/cerveau"],
  ["/protected/duels", "/jeu/duels"],
  ["/protected", "/jeu"],
] as const;

export const PLAYER_HOME_URL_V1 = "/jeu";

/** Convert old bookmark and magic-link paths into their new canonical form. */
export function canonicalPlayerUrlV1(path: string): string {
  for (const [legacy, canonical] of PLAYER_ROUTE_ALIASES_V1) {
    if (path === legacy || path.startsWith(legacy + "/")) return canonical + path.slice(legacy.length);
  }
  return path;
}

export function isPlayerUrlV1(path: string): boolean {
  return /^\/jeu(?:\/[A-Za-z0-9_-]+)*$/.test(path);
}
