import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

// ============================================================
// Culture Point G — Batch Content Importer
// ============================================================
//
// Preview everything:
//
// node scripts/import-all-content.mjs --dry-run
//
// Import pending content as drafts:
//
// node scripts/import-all-content.mjs --sync-drafts
//
// Publish approved content:
//
// node scripts/import-all-content.mjs --publish-approved
//
// IMPORTANT:
// No mode = no database write.
// ============================================================

const ROOT_DIRECTORY =
  path.resolve(
    process.cwd(),
    "content/nodes",
  );

const IMPORTER_PATH =
  path.resolve(
    process.cwd(),
    "scripts/import-content.mjs",
  );

const args =
  process.argv.slice(2);

const dryRun =
  args.includes("--dry-run");

const syncDrafts =
  args.includes("--sync-drafts");

const publishApproved =
  args.includes(
    "--publish-approved",
  );

// ------------------------------------------------------------
// Guard
// ------------------------------------------------------------

const selectedModes = [
  dryRun,
  syncDrafts,
  publishApproved,
].filter(Boolean).length;

if (selectedModes !== 1) {
  console.error(
    "Usage:",
  );

  console.error("");

  console.error(
    "  node scripts/import-all-content.mjs --dry-run",
  );

  console.error(
    "  node scripts/import-all-content.mjs --sync-drafts",
  );

  console.error(
    "  node scripts/import-all-content.mjs --publish-approved",
  );

  console.error("");

  console.error(
    "Choose exactly one mode.",
  );

  process.exit(1);
}

if (
  !fs.existsSync(
    ROOT_DIRECTORY,
  )
) {
  console.error(
    "❌ content/nodes directory not found.",
  );

  process.exit(1);
}

if (
  !fs.existsSync(
    IMPORTER_PATH,
  )
) {
  console.error(
    "❌ scripts/import-content.mjs not found.",
  );

  process.exit(1);
}

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------

function findJsonFiles(
  directory,
) {
  const result = [];

  const entries =
    fs.readdirSync(
      directory,
      {
        withFileTypes: true,
      },
    );

  for (
    const entry of entries
  ) {
    const fullPath =
      path.join(
        directory,
        entry.name,
      );

    if (
      entry.isDirectory()
    ) {
      result.push(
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
      result.push(
        fullPath,
      );
    }
  }

  return result;
}

function relativePath(
  filePath,
) {
  return path.relative(
    process.cwd(),
    filePath,
  );
}

function loadContent(
  filePath,
) {
  return JSON.parse(
    fs.readFileSync(
      filePath,
      "utf8",
    ),
  );
}

function runImporter(
  filePath,
  importerArgs,
) {
  const result =
    spawnSync(
      process.execPath,
      [
        IMPORTER_PATH,
        filePath,
        ...importerArgs,
      ],
      {
        stdio: "inherit",
      },
    );

  return (
    result.status === 0
  );
}

// ------------------------------------------------------------
// Files
// ------------------------------------------------------------

const files =
  findJsonFiles(
    ROOT_DIRECTORY,
  ).sort();

if (
  files.length === 0
) {
  console.error(
    "❌ No Knowledge Node files found.",
  );

  process.exit(1);
}

// ------------------------------------------------------------
// Stats
// ------------------------------------------------------------

let processed = 0;
let succeeded = 0;
let failed = 0;
let skipped = 0;

let pendingCount = 0;
let approvedCount = 0;

const failures = [];

// ------------------------------------------------------------
// Header
// ------------------------------------------------------------

console.log("");
console.log(
  "============================================================",
);

console.log(
  "📚 CULTURE POINT G — BATCH CONTENT PIPELINE",
);

console.log(
  "============================================================",
);

console.log("");

console.log(
  `Files found: ${files.length}`,
);

console.log(
  `Mode: ${
    dryRun
      ? "DRY RUN"
      : syncDrafts
        ? "SYNC DRAFTS"
        : "PUBLISH APPROVED"
  }`,
);

console.log("");

// ------------------------------------------------------------
// Process
// ------------------------------------------------------------

for (
  const filePath of files
) {
  const displayedPath =
    relativePath(
      filePath,
    );

  let content;

  try {
    content =
      loadContent(
        filePath,
      );
  } catch (error) {
    failed += 1;

    failures.push(
      `${displayedPath}: invalid JSON`,
    );

    console.log(
      `❌ ${displayedPath}`,
    );

    continue;
  }

  const status =
    content.editorial_review
      ?.status;

  if (
    status === "pending"
  ) {
    pendingCount += 1;
  }

  if (
    status === "approved"
  ) {
    approvedCount += 1;
  }

  // ----------------------------------------------------------
  // DRY RUN
  //
  // Preview the intended lifecycle:
  // pending  -> draft
  // approved -> validated
  // ----------------------------------------------------------

  if (dryRun) {
    processed += 1;

    console.log("");
    console.log(
      `▶ ${displayedPath}`,
    );

    console.log(
      `  Editorial: ${status ?? "unknown"}`,
    );

    const importerArgs =
      status === "approved"
        ? [
            "--dry-run",
            "--publish",
          ]
        : [
            "--dry-run",
          ];

    const success =
      runImporter(
        filePath,
        importerArgs,
      );

    if (success) {
      succeeded += 1;
    } else {
      failed += 1;

      failures.push(
        displayedPath,
      );
    }

    continue;
  }

  // ----------------------------------------------------------
  // SYNC DRAFTS
  // ----------------------------------------------------------

  if (syncDrafts) {
    if (
      status !== "pending"
    ) {
      skipped += 1;

      console.log(
        `⏭️  ${displayedPath} — skipped (${status ?? "unknown"})`,
      );

      continue;
    }

    processed += 1;

    console.log("");
    console.log(
      `▶ Importing draft: ${displayedPath}`,
    );

    const success =
      runImporter(
        filePath,
        [],
      );

    if (success) {
      succeeded += 1;
    } else {
      failed += 1;

      failures.push(
        displayedPath,
      );
    }

    continue;
  }

  // ----------------------------------------------------------
  // PUBLISH APPROVED
  // ----------------------------------------------------------

  if (
    publishApproved
  ) {
    if (
      status !== "approved"
    ) {
      skipped += 1;

      console.log(
        `⏭️  ${displayedPath} — skipped (${status ?? "unknown"})`,
      );

      continue;
    }

    processed += 1;

    console.log("");
    console.log(
      `▶ Publishing: ${displayedPath}`,
    );

    const success =
      runImporter(
        filePath,
        [
          "--publish",
        ],
      );

    if (success) {
      succeeded += 1;
    } else {
      failed += 1;

      failures.push(
        displayedPath,
      );
    }
  }
}

// ------------------------------------------------------------
// Report
// ------------------------------------------------------------

console.log("");
console.log(
  "============================================================",
);

console.log(
  "📊 BATCH REPORT",
);

console.log(
  "============================================================",
);

console.log("");

console.log(
  `Files found      : ${files.length}`,
);

console.log(
  `Editorial pending: ${pendingCount}`,
);

console.log(
  `Editorial approved: ${approvedCount}`,
);

console.log("");

console.log(
  `Processed : ${processed}`,
);

console.log(
  `Succeeded : ${succeeded}`,
);

console.log(
  `Skipped   : ${skipped}`,
);

console.log(
  `Failed    : ${failed}`,
);

// ------------------------------------------------------------
// Failures
// ------------------------------------------------------------

if (
  failures.length > 0
) {
  console.log("");
  console.log(
    "Failures:",
  );

  for (
    const failure of
    failures
  ) {
    console.log(
      `  - ${failure}`,
    );
  }

  console.log("");

  console.error(
    "❌ Batch completed with errors.",
  );

  process.exit(1);
}

// ------------------------------------------------------------
// Success
// ------------------------------------------------------------

console.log("");

if (dryRun) {
  console.log(
    "✅ Dry run complete. No database changes were made.",
  );
}

if (syncDrafts) {
  console.log(
    "✅ All pending content synchronized as drafts.",
  );
}

if (
  publishApproved
) {
  console.log(
    "✅ All approved content published successfully.",
  );
}

console.log("");