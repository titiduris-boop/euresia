import { buildFactorySteps, editorialErrors, factoryMissionErrors } from "./content/mission-factory-v1.mjs";
import { loadContentCatalog } from "./content/catalog-v2.mjs";
import { auditQuality } from "./content/quality-gates-v2.mjs";
import { parseOnlySlugs, selectMissionContent } from "./content/mission-selection-v1.mjs";
import fs from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";

import {
  createClient,
} from "@supabase/supabase-js";

// ============================================================
// Eurésia — Mission Factory V2
// ============================================================
//
// Source of truth:
//   content/nodes/**/*.json
//
// Only editorial_review.status === "approved" is eligible.
//
// One approved Knowledge Node becomes:
//
// Mission
//   1. discovery      -> Learning Card V2 (V1 fallback) built from the approved Knowledge Node
//   2. comprehension  -> interaction #1
//   3. reactivation   -> interaction #2
//   4. challenge      -> interaction #3
//
// Modes:
//
// node scripts/sync-missions.mjs --dry-run
// node scripts/sync-missions.mjs --sync
// Optional in either mode: --only-slugs=slug1,slug2,...
//
// Safe to run repeatedly.
// ============================================================

const argv = process.argv.slice(2);
const args =
  new Set(
    argv,
  );

const dryRun =
  args.has("--dry-run");

const sync =
  args.has("--sync");

if (
  Number(dryRun) +
    Number(sync) !==
  1
) {
  console.error(
    [
      "",
      "Usage:",
      "  node scripts/sync-missions.mjs --dry-run [--only-slugs=slug1,slug2,...]",
      "  node scripts/sync-missions.mjs --sync [--only-slugs=slug1,slug2,...]",
      "",
    ].join("\n"),
  );

  process.exit(1);
}

// ------------------------------------------------------------
// Environment
// ------------------------------------------------------------

let onlySlugs;
try {
  onlySlugs = parseOnlySlugs(argv);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

try {
  if (
    typeof process.loadEnvFile ===
    "function"
  ) {
    process.loadEnvFile(
      path.resolve(
        process.cwd(),
        ".env.local",
      ),
    );
  }
} catch {
  // Environment may already be loaded.
}

const SUPABASE_URL =
  process.env
    .NEXT_PUBLIC_SUPABASE_URL;

const SUPABASE_SECRET_KEY =
  process.env
    .SUPABASE_SECRET_KEY;

if (
  !SUPABASE_URL ||
  !SUPABASE_SECRET_KEY
) {
  console.error(
    "❌ Missing Supabase environment variables.",
  );

  process.exit(1);
}

const supabase =
  createClient(
    SUPABASE_URL,
    SUPABASE_SECRET_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );

// ------------------------------------------------------------
// Paths
// ------------------------------------------------------------

const CONTENT_ROOT =
  path.resolve(
    process.cwd(),
    "content/nodes",
  );

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------

function findJsonFiles(
  directory,
) {
  const files = [];

  for (
    const entry of
    fs.readdirSync(
      directory,
      {
        withFileTypes: true,
      },
    )
  ) {
    const fullPath =
      path.join(
        directory,
        entry.name,
      );

    if (
      entry.isDirectory()
    ) {
      files.push(
        ...findJsonFiles(
          fullPath,
        ),
      );

      continue;
    }

    if (
      entry.isFile() &&
      entry.name.endsWith(
        ".json",
      )
    ) {
      files.push(
        fullPath,
      );
    }
  }

  return files;
}

function loadJson(
  filePath,
) {
  return JSON.parse(
    fs.readFileSync(
      filePath,
      "utf8",
    ),
  );
}

function relativePath(
  filePath,
) {
  return path.relative(
    process.cwd(),
    filePath,
  );
}

function sameJson(
  left,
  right,
) {
  return (
    isDeepStrictEqual(left ?? {}, right ?? {})
  );
}

function fail(
  message,
) {
  throw new Error(
    message,
  );
}

// ------------------------------------------------------------
// Load approved editorial content
// ------------------------------------------------------------

if (
  !fs.existsSync(
    CONTENT_ROOT,
  )
) {
  console.error(
    "❌ content/nodes not found.",
  );

  process.exit(1);
}

const catalog =
  findJsonFiles(
    CONTENT_ROOT,
  )
    .sort()
    .map(
      (filePath) => ({
        filePath,
        content:
          loadJson(
            filePath,
          ),
      }),
    );

let approvedContent;
try {
  approvedContent = selectMissionContent(catalog, onlySlugs);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

if (
  approvedContent.length ===
  0
) {
  console.error(
    "❌ No approved editorial content found.",
  );

  process.exit(1);
}

// ------------------------------------------------------------
// Stats
// ------------------------------------------------------------

// Fail before any database request/write if approved content has hard errors.
const quality = auditQuality(loadContentCatalog().map(entry => entry.content));
const selectedSlugs = onlySlugs === null ? null : new Set(onlySlugs);
const hardErrors = quality.issues.filter(issue => issue.severity === "ERROR" && issue.status === "approved"
  && (selectedSlugs === null || selectedSlugs.has(issue.slug)));
if (hardErrors.length) {
  console.error(hardErrors.map(issue => `${issue.slug}: ${issue.code}: ${issue.message}`).join("\n"));
  process.exit(1);
}

const stats = {
  approvedNodes: 0,

  missionsCreated: 0,
  missionsUpdated: 0,
  missionsUnchanged: 0,

  stepsCreated: 0,
  stepsUpdated: 0,
  stepsUnchanged: 0,

  failures: 0,
};

const failures = [];

// ------------------------------------------------------------
// Header
// ------------------------------------------------------------

console.log("");
console.log(
  "============================================================",
);

console.log(
  "🎮 EURÉSIA — MISSION FACTORY V2",
);

console.log(
  "============================================================",
);

console.log("");

console.log(
  `Mode: ${
    dryRun
      ? "DRY RUN"
      : "SYNC"
  }`,
);

console.log(
  `Approved content: ${approvedContent.length}`,
);
if (onlySlugs !== null) console.log(`Only slugs: ${onlySlugs.join(",")}`);

console.log("");

// ------------------------------------------------------------
// Process nodes
// ------------------------------------------------------------

for (
  const {
    filePath,
    content,
  } of approvedContent
) {
  stats.approvedNodes += 1;

  try {
    const editorialShapeErrors = editorialErrors(content);
    if (editorialShapeErrors.length) fail(editorialShapeErrors.join("; "));

    // --------------------------------------------------------
    // Validate editorial shape required by Mission Factory
    // --------------------------------------------------------

    if (
      typeof content.slug !==
        "string" ||
      !content.slug
    ) {
      fail(
        "Missing Knowledge Node slug.",
      );
    }

    if (
      typeof content.title !==
        "string" ||
      !content.title
    ) {
      fail(
        "Missing Knowledge Node title.",
      );
    }

    if (
      typeof content.core_idea !==
        "string" ||
      !content.core_idea.trim()
    ) {
      fail(
        "Missing core_idea.",
      );
    }

    if (
      !Array.isArray(
        content.interactions,
      ) ||
      content.interactions.length !==
        3
    ) {
      fail(
        `Expected exactly 3 interactions, found ${
          Array.isArray(
            content.interactions,
          )
            ? content
                .interactions
                .length
            : 0
        }.`,
      );
    }

    // --------------------------------------------------------
    // Resolve canonical validated Knowledge Node
    // --------------------------------------------------------

    const {
      data: node,
      error: nodeError,
    } =
      await supabase
        .from(
          "knowledge_nodes",
        )
        .select(
          [
            "id",
            "chapter_id",
            "slug",
            "title",
            "validation_status",
          ].join(","),
        )
        .eq(
          "slug",
          content.slug,
        )
        .eq(
          "validation_status",
          "validated",
        )
        .single();

    if (
      nodeError ||
      !node
    ) {
      fail(
        `Validated Knowledge Node not found in database: ${content.slug}`,
      );
    }

    // --------------------------------------------------------
    // Resolve the 3 validated interactions
    //
    // JSON order is pedagogical order:
    //
    // 1 => comprehension
    // 2 => reactivation
    // 3 => challenge
    // --------------------------------------------------------

    const interactionSlugs =
      content.interactions.map(
        (interaction) =>
          interaction.slug,
      );

    if (
      interactionSlugs.some(
        (slug) =>
          typeof slug !==
            "string" ||
          !slug,
      )
    ) {
      fail(
        "One or more interactions have no slug.",
      );
    }

    const {
      data: dbInteractions,
      error:
        interactionsError,
    } =
      await supabase
        .from(
          "interactions",
        )
        .select(
          [
            "id",
            "slug",
            "knowledge_node_id",
            "validation_status",
          ].join(","),
        )
        .eq(
          "knowledge_node_id",
          node.id,
        )
        .eq(
          "validation_status",
          "validated",
        )
        .in(
          "slug",
          interactionSlugs,
        );

    if (
      interactionsError ||
      !dbInteractions
    ) {
      fail(
        `Unable to load interactions for ${content.slug}.`,
      );
    }

    const interactionMap =
      new Map(
        dbInteractions.map(
          (interaction) => [
            interaction.slug,
            interaction,
          ],
        ),
      );

    const orderedInteractions =
      interactionSlugs.map(
        (slug) => {
          const interaction =
            interactionMap.get(
              slug,
            );

          if (
            !interaction
          ) {
            fail(
              `Validated interaction missing: ${slug}`,
            );
          }

          return interaction;
        },
      );

    // --------------------------------------------------------
    // Mission model
    // --------------------------------------------------------

    const desiredMission = {
      chapter_id:
        node.chapter_id,

      // Same canonical slug as Knowledge Node.
      //
      // Tables are separate, so this is safe and makes
      // editorial mission provenance obvious.
      slug:
        content.slug,

      title:
        content.title,

      description:
        content.core_idea,

      estimated_duration_seconds:
        60,

      validation_status:
        "validated",
    };

    // --------------------------------------------------------
    // Find Mission
    // --------------------------------------------------------

    const {
      data:
        existingMissions,
      error:
        existingMissionError,
    } =
      await supabase
        .from(
          "missions",
        )
        .select(
          [
            "id",
            "chapter_id",
            "slug",
            "title",
            "description",
            "estimated_duration_seconds",
            "validation_status",
          ].join(","),
        )
        .eq(
          "slug",
          content.slug,
        );

    if (
      existingMissionError
    ) {
      fail(
        `Unable to load Mission ${content.slug}.`,
      );
    }

    if (
      existingMissions.length >
      1
    ) {
      fail(
        `Duplicate Mission slug in database: ${content.slug}`,
      );
    }

    let missionId;

    if (
      existingMissions.length ===
      0
    ) {
      // ------------------------------------------------------
      // Create Mission
      // ------------------------------------------------------

      if (
        dryRun
      ) {
        stats.missionsCreated +=
          1;

        missionId =
          null;
      } else {
        const {
          data:
            createdMission,
          error:
            createMissionError,
        } =
          await supabase
            .from(
              "missions",
            )
            .insert(
              desiredMission,
            )
            .select(
              "id",
            )
            .single();

        if (
          createMissionError ||
          !createdMission
        ) {
          fail(
            `Unable to create Mission ${content.slug}: ${
              createMissionError
                ?.message ??
              "unknown error"
            }`,
          );
        }

        missionId =
          createdMission.id;

        stats.missionsCreated +=
          1;
      }
    } else {
      // ------------------------------------------------------
      // Existing Mission
      // ------------------------------------------------------

      const mission =
        existingMissions[0];

      missionId =
        mission.id;

      const changed =
        mission.chapter_id !==
          desiredMission.chapter_id ||
        mission.title !==
          desiredMission.title ||
        mission.description !==
          desiredMission.description ||
        Number(
          mission
            .estimated_duration_seconds,
        ) !==
          desiredMission
            .estimated_duration_seconds ||
        mission.validation_status !==
          desiredMission.validation_status;

      if (
        changed
      ) {
        if (
          !dryRun
        ) {
          const {
            error:
              updateMissionError,
          } =
            await supabase
              .from(
                "missions",
              )
              .update(
                desiredMission,
              )
              .eq(
                "id",
                mission.id,
              );

          if (
            updateMissionError
          ) {
            fail(
              `Unable to update Mission ${content.slug}: ${updateMissionError.message}`,
            );
          }
        }

        stats.missionsUpdated +=
          1;
      } else {
        stats.missionsUnchanged +=
          1;
      }
    }

    // --------------------------------------------------------
    // Desired Mission steps
    // --------------------------------------------------------

    const desiredSteps = buildFactorySteps(content, orderedInteractions);
    const contractErrors = factoryMissionErrors(content, node, desiredMission, desiredSteps, orderedInteractions);
    if (contractErrors.length) fail(contractErrors.join("; "));

    // --------------------------------------------------------
    // New Mission during dry-run:
    //
    // We cannot query steps because the Mission does not
    // actually exist yet.
    // --------------------------------------------------------

    if (
      dryRun &&
      !missionId
    ) {
      stats.stepsCreated +=
        desiredSteps.length;

      console.log(
        `🟢 CREATE  ${content.title}`,
      );

      continue;
    }

    // --------------------------------------------------------
    // Existing steps
    // --------------------------------------------------------

    const {
      data:
        existingSteps,
      error:
        existingStepsError,
    } =
      await supabase
        .from(
          "mission_steps",
        )
        .select(
          [
            "id",
            "position",
            "role",
            "interaction_id",
            "public_payload",
          ].join(","),
        )
        .eq(
          "mission_id",
          missionId,
        )
        .order(
          "position",
          {
            ascending: true,
          },
        );

    if (
      existingStepsError
    ) {
      fail(
        `Unable to load Mission steps for ${content.slug}.`,
      );
    }

    // --------------------------------------------------------
    // Safety:
    //
    // Factory never silently deletes unexpected steps because
    // old attempts may reference them.
    // --------------------------------------------------------

    const expectedPositions =
      new Set(
        desiredSteps.map(
          (step) =>
            step.position,
        ),
      );

    const unexpectedSteps =
      existingSteps.filter(
        (step) =>
          !expectedPositions.has(
            step.position,
          ),
      );

    if (
      unexpectedSteps.length >
      0
    ) {
      fail(
        `Mission ${content.slug} contains unexpected step positions: ${
          unexpectedSteps
            .map(
              (step) =>
                step.position,
            )
            .join(", ")
        }`,
      );
    }

    // --------------------------------------------------------
    // Upsert steps by position
    // --------------------------------------------------------

    for (
      const desiredStep of
      desiredSteps
    ) {
      const existingStep =
        existingSteps.find(
          (step) =>
            step.position ===
            desiredStep.position,
        );

      if (
        !existingStep
      ) {
        if (
          !dryRun
        ) {
          const {
            error:
              createStepError,
          } =
            await supabase
              .from(
                "mission_steps",
              )
              .insert({
                mission_id:
                  missionId,

                ...desiredStep,
              });

          if (
            createStepError
          ) {
            fail(
              `Unable to create step ${desiredStep.position} for ${content.slug}: ${createStepError.message}`,
            );
          }
        }

        stats.stepsCreated +=
          1;

        continue;
      }

      const changed =
        existingStep.role !==
          desiredStep.role ||
        existingStep
          .interaction_id !==
          desiredStep
            .interaction_id ||
        !sameJson(
          existingStep
            .public_payload,
          desiredStep
            .public_payload,
        );

      if (
        changed
      ) {
        if (
          !dryRun
        ) {
          const {
            error:
              updateStepError,
          } =
            await supabase
              .from(
                "mission_steps",
              )
              .update({
                role:
                  desiredStep.role,

                interaction_id:
                  desiredStep
                    .interaction_id,

                public_payload:
                  desiredStep
                    .public_payload,
              })
              .eq(
                "id",
                existingStep.id,
              );

          if (
            updateStepError
          ) {
            fail(
              `Unable to update step ${desiredStep.position} for ${content.slug}: ${updateStepError.message}`,
            );
          }
        }

        stats.stepsUpdated +=
          1;
      } else {
        stats.stepsUnchanged +=
          1;
      }
    }

    const missionChanged =
      existingMissions.length ===
        0 ||
      stats.missionsUpdated >
        0;

    console.log(
      `${
        missionChanged
          ? "🟡 SYNC  "
          : "✅ READY "
      } ${content.title}`,
    );
  } catch (error) {
    stats.failures += 1;

    failures.push({
      file:
        relativePath(
          filePath,
        ),

      slug:
        content?.slug ??
        "unknown",

      message:
        error instanceof Error
          ? error.message
          : String(
              error,
            ),
    });

    console.log(
      `❌ FAIL   ${
        content?.title ??
        relativePath(
          filePath,
        )
      }`,
    );
  }
}

// ------------------------------------------------------------
// Final report
// ------------------------------------------------------------

console.log("");
console.log(
  "============================================================",
);

console.log(
  "📊 MISSION FACTORY REPORT",
);

console.log(
  "============================================================",
);

console.log("");

console.log(
  `Approved nodes      : ${stats.approvedNodes}`,
);

console.log("");

console.log(
  `Missions created    : ${stats.missionsCreated}`,
);

console.log(
  `Missions updated    : ${stats.missionsUpdated}`,
);

console.log(
  `Missions unchanged  : ${stats.missionsUnchanged}`,
);

console.log("");

console.log(
  `Steps created       : ${stats.stepsCreated}`,
);

console.log(
  `Steps updated       : ${stats.stepsUpdated}`,
);

console.log(
  `Steps unchanged     : ${stats.stepsUnchanged}`,
);

console.log("");

console.log(
  `Failures            : ${stats.failures}`,
);

if (
  failures.length >
  0
) {
  console.log("");
  console.log(
    "============================================================",
  );

  console.log(
    "❌ FAILURES",
  );

  console.log(
    "============================================================",
  );

  for (
    const failure of
    failures
  ) {
    console.log("");
    console.log(
      failure.file,
    );

    console.log(
      `  slug: ${failure.slug}`,
    );

    console.log(
      `  ${failure.message}`,
    );
  }

  console.log("");
  process.exit(1);
}

console.log("");

if (
  dryRun
) {
  console.log(
    "✅ Dry-run completed. No database writes were performed.",
  );
} else {
  console.log(
    "✅ Mission catalogue synchronized successfully.",
  );
}

console.log("");
