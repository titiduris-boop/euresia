export const PLAYER_LEVEL_MODEL_VERSION = "v0";

export type PlayerLevelProgress = {
  level: number;
  totalXp: number;

  currentLevelXp: number;
  nextLevelXp: number;

  xpIntoLevel: number;
  xpNeededForLevel: number;
  xpRemaining: number;

  progress: number;
};

function xpRequiredForLevel(
  level: number,
) {
  if (level <= 1) {
    return 0;
  }

  // V0 curve:
  //
  // Level 1 ->   0 XP
  // Level 2 -> 100 XP
  // Level 3 -> 300 XP
  // Level 4 -> 600 XP
  // Level 5 -> 1000 XP
  //
  return (
    50 *
    level *
    (level - 1)
  );
}

export function getPlayerLevelProgress(
  totalXp: number,
): PlayerLevelProgress {
  const safeTotalXp =
    Math.max(
      0,
      Math.floor(totalXp),
    );

  let level = 1;

  while (
    safeTotalXp >=
    xpRequiredForLevel(
      level + 1,
    )
  ) {
    level += 1;
  }

  const currentLevelXp =
    xpRequiredForLevel(level);

  const nextLevelXp =
    xpRequiredForLevel(
      level + 1,
    );

  const xpIntoLevel =
    safeTotalXp -
    currentLevelXp;

  const xpNeededForLevel =
    nextLevelXp -
    currentLevelXp;

  const xpRemaining =
    nextLevelXp -
    safeTotalXp;

  const progress =
    xpNeededForLevel > 0
      ? xpIntoLevel /
        xpNeededForLevel
      : 0;

  return {
    level,

    totalXp:
      safeTotalXp,

    currentLevelXp,

    nextLevelXp,

    xpIntoLevel,

    xpNeededForLevel,

    xpRemaining,

    progress:
      Math.min(
        1,
        Math.max(
          0,
          progress,
        ),
      ),
  };
}