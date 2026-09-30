import assert from "node:assert/strict";

import {
  planExpressSessionV1,
  ratingToTargetDifficultyV1,
  type MissionCandidateV1,
} from "../lib/learning/session-planner-v1.ts";

const NOW =
  "2026-09-30T12:00:00.000Z";

const strict =
  process.argv.includes(
    "--strict",
  );

let baselineFailures = 0;
let targetGaps = 0;

function candidate(
  id: string,
  overrides: Partial<MissionCandidateV1> = {},
): MissionCandidateV1 {
  return {
    missionId: id,
    missionSlug: id,

    knowledgeNodeId:
      `node-${id}`,

    domainId:
      "domain-default",

    baseDifficulty: 3,
    importance: 3,

    mastery: null,
    confidence: null,
    currentState: null,

    nextReviewAt: null,
    lastSeenAt: null,

    successfulReviews: 0,
    failedReviews: 0,

    domainPreferencePosition:
      null,

    domainRating:
      null,

    completedRecently:
      false,

    ...overrides,
  };
}

function plan(
  candidates:
    MissionCandidateV1[],
  overrides: Partial<{
    globalRating: number;
    completedExpressSessionCount:
      number;
    now: string;
    maxSlots: number;
  }> = {},
) {
  return planExpressSessionV1({
    candidates,

    context: {
      globalRating:
        overrides.globalRating ??
        600,

      completedExpressSessionCount:
        overrides
          .completedExpressSessionCount ??
        0,

      now:
        overrides.now ??
        NOW,

      maxSlots:
        overrides.maxSlots ??
        3,
    },
  });
}

function baseline(
  name: string,
  fn: () => void,
) {
  try {
    fn();

    console.log(
      `✅ BASELINE — ${name}`,
    );
  } catch (error) {
    baselineFailures += 1;

    console.error(
      `❌ BASELINE — ${name}`,
    );

    console.error(
      error,
    );
  }
}

function target(
  name: string,
  fn: () => void,
) {
  try {
    fn();

    console.log(
      `✅ TARGET   — ${name}`,
    );
  } catch (error) {
    targetGaps += 1;

    console.log(
      `🟡 GAP      — ${name}`,
    );

    if (strict) {
      baselineFailures += 1;

      console.error(
        error,
      );
    }
  }
}

// ========================================================
// BASELINE 1
// KR -> difficulty anchors
// ========================================================

baseline(
  "Knowledge Rating maps to expected difficulty anchors",
  () => {
    assert.equal(
      ratingToTargetDifficultyV1(
        300,
      ),
      1,
    );

    assert.equal(
      ratingToTargetDifficultyV1(
        450,
      ),
      2,
    );

    assert.equal(
      ratingToTargetDifficultyV1(
        600,
      ),
      3,
    );

    assert.equal(
      ratingToTargetDifficultyV1(
        750,
      ),
      4,
    );

    assert.equal(
      ratingToTargetDifficultyV1(
        900,
      ),
      5,
    );
  },
);

// ========================================================
// BASELINE 2
// Due + fragile should dominate consolidation
// ========================================================

baseline(
  "A due fragile knowledge beats a fresh healthier knowledge",
  () => {
    const result =
      plan(
        [
          candidate(
            "due-fragile",
            {
              domainId:
                "science",

              mastery:
                0.55,

              confidence:
                0.4,

              currentState:
                "fragile",

              nextReviewAt:
                "2026-09-25T12:00:00.000Z",

              lastSeenAt:
                "2026-09-20T12:00:00.000Z",

              successfulReviews:
                1,

              failedReviews:
                2,
            },
          ),

          candidate(
            "fresh-learning",
            {
              domainId:
                "history",

              mastery:
                0.7,

              confidence:
                0.8,

              currentState:
                "learning",

              nextReviewAt:
                "2026-10-10T12:00:00.000Z",

              lastSeenAt:
                "2026-09-20T12:00:00.000Z",

              successfulReviews:
                3,

              failedReviews:
                0,
            },
          ),
        ],
        {
          maxSlots: 1,
        },
      );

    assert.equal(
      result.slots[0]
        ?.missionId,
      "due-fragile",
    );

    assert.match(
      result.slots[0]
        ?.selectionReason ??
        "",
      /review_due/,
    );
  },
);

// ========================================================
// BASELINE 3
// Anti repetition
// ========================================================

baseline(
  "A recently completed Mission is strongly penalized",
  () => {
    const result =
      plan(
        [
          candidate(
            "recent",
            {
              mastery:
                0.6,

              confidence:
                0.6,

              currentState:
                "learning",

              lastSeenAt:
                "2026-09-29T18:00:00.000Z",

              completedRecently:
                true,
            },
          ),

          candidate(
            "older",
            {
              mastery:
                0.6,

              confidence:
                0.6,

              currentState:
                "learning",

              lastSeenAt:
                "2026-09-20T12:00:00.000Z",

              completedRecently:
                false,
            },
          ),
        ],
        {
          maxSlots: 1,
        },
      );

    assert.equal(
      result.slots[0]
        ?.missionId,
      "older",
    );
  },
);

// ========================================================
// BASELINE 4
// Favorite domain helps, but variety prevents tunnel vision
// ========================================================

baseline(
  "A new player's favorite domain is favored without filling the whole session",
  () => {
    const result =
      plan([
        candidate(
          "history-1",
          {
            domainId:
              "history",

            domainPreferencePosition:
              1,
          },
        ),

        candidate(
          "history-2",
          {
            domainId:
              "history",

            domainPreferencePosition:
              1,
          },
        ),

        candidate(
          "history-3",
          {
            domainId:
              "history",

            domainPreferencePosition:
              1,
          },
        ),

        candidate(
          "science-1",
          {
            domainId:
              "science",
          },
        ),

        candidate(
          "geography-1",
          {
            domainId:
              "geography",
          },
        ),
      ]);

    assert.equal(
      result.slots.length,
      3,
    );

    assert.equal(
      result.slots[0]
        ?.domainId,
      "history",
    );

    const domainCount =
      new Set(
        result.slots.map(
          (slot) =>
            slot.domainId,
        ),
      ).size;

    assert.ok(
      domainCount >= 2,
      "Expected at least two domains in the Session",
    );
  },
);

// ========================================================
// BASELINE 5
// Discovery / Surprise deterministic rotation
// ========================================================

baseline(
  "Every third completed Express Session uses Surprise for slot 3",
  () => {
    const result =
      plan(
        [
          candidate(
            "history",
            {
              domainId:
                "history",
            },
          ),

          candidate(
            "science",
            {
              domainId:
                "science",
            },
          ),

          candidate(
            "sport",
            {
              domainId:
                "sport",
            },
          ),

          candidate(
            "geography",
            {
              domainId:
                "geography",
            },
          ),
        ],
        {
          completedExpressSessionCount:
            2,
        },
      );

    assert.equal(
      result.slots[2]
        ?.intention,
      "surprise",
    );
  },
);

// ========================================================
// TARGET 1
//
// Desired 20D behavior:
// difficulty should follow the Domain KR when available,
// not only the Global KR.
//
// CURRENT V1 SHOULD REPORT THIS AS A GAP.
// ========================================================

target(
  "A weak domain uses its own KR to choose accessible progression difficulty",
  () => {
    const result =
      plan(
        [
          candidate(
            "weak-domain-level-1",
            {
              domainId:
                "economy",

              baseDifficulty:
                1,

              domainRating:
                300,

              importance:
                5,
            },
          ),

          candidate(
            "weak-domain-level-4",
            {
              domainId:
                "economy",

              baseDifficulty:
                4,

              domainRating:
                300,

              importance:
                5,
            },
          ),
        ],
        {
          globalRating:
            750,

          maxSlots:
            1,
        },
      );

    assert.equal(
      result.slots[0]
        ?.missionId,
      "weak-domain-level-1",
    );
  },
);

// ========================================================
// TARGET 2
//
// Desired 20D behavior:
// repeated failures should create more pressure than
// a single isolated failure.
//
// CURRENT V1 SHOULD REPORT THIS AS A GAP.
// ========================================================

target(
  "Repeated failures create more consolidation pressure than one isolated failure",
  () => {
    const result =
      plan(
        [
          candidate(
            "a-one-failure",
            {
              mastery:
                0.6,

              confidence:
                0.5,

              currentState:
                "fragile",

              lastSeenAt:
                "2026-09-20T12:00:00.000Z",

              successfulReviews:
                0,

              failedReviews:
                1,
            },
          ),

          candidate(
            "z-many-failures",
            {
              mastery:
                0.6,

              confidence:
                0.5,

              currentState:
                "fragile",

              lastSeenAt:
                "2026-09-20T12:00:00.000Z",

              successfulReviews:
                0,

              failedReviews:
                6,
            },
          ),
        ],
        {
          maxSlots:
            1,
        },
      );

    assert.equal(
      result.slots[0]
        ?.missionId,
      "z-many-failures",
    );
  },
);

// ========================================================
// Summary
// ========================================================

console.log("");
console.log(
  "========================================",
);

console.log(
  "Session Planner V1 scenario report",
);

console.log(
  "========================================",
);

console.log(
  `Baseline failures : ${baselineFailures}`,
);

console.log(
  `Target gaps       : ${targetGaps}`,
);

if (
  strict
) {
  console.log(
    "Mode              : STRICT",
  );
} else {
  console.log(
    "Mode              : characterization",
  );
}

if (
  baselineFailures >
  0
) {
  process.exitCode =
    1;
}