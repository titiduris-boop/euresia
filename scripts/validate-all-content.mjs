import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

// ============================================================
// Culture Point G — Validate All Content
// ============================================================
//
// Usage:
//
// node scripts/validate-all-content.mjs
//
// Scans every JSON Knowledge Node inside content/nodes,
// runs the canonical validator, then prints a coverage report.
// ============================================================

const ROOT_DIRECTORY =
  path.resolve(
    process.cwd(),
    "content/nodes",
  );

const VALIDATOR_PATH =
  path.resolve(
    process.cwd(),
    "scripts/validate-content.mjs",
  );

const DOMAIN_ORDER = [
  "Histoire",
  "Géographie",
  "Sciences",
  "Arts & Culture",
  "Économie",
  "Politique & Institutions",
  "Sport",
];

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------

function findJsonFiles(
  directory,
) {
  const files = [];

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

function incrementMap(
  map,
  key,
  amount = 1,
) {
  map.set(
    key,
    (
      map.get(key) ??
      0
    ) + amount,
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

// ------------------------------------------------------------
// Preflight
// ------------------------------------------------------------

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
    VALIDATOR_PATH,
  )
) {
  console.error(
    "❌ scripts/validate-content.mjs not found.",
  );

  process.exit(1);
}

const files =
  findJsonFiles(
    ROOT_DIRECTORY,
  ).sort();

if (
  files.length === 0
) {
  console.error(
    "❌ No Knowledge Node JSON files found in content/nodes.",
  );

  process.exit(1);
}

// ------------------------------------------------------------
// Stats
// ------------------------------------------------------------

const domainCounts =
  new Map();

const difficultyCounts =
  new Map();

const importanceCounts =
  new Map();

let approvedCount = 0;
let pendingCount = 0;

let sourceCount = 0;
let interactionCount = 0;

let validCount = 0;
let invalidCount = 0;

const failures = [];

// ------------------------------------------------------------
// Validation
// ------------------------------------------------------------

console.log("");
console.log(
  "============================================================",
);

console.log(
  "🧠 CULTURE POINT G — CONTENT VALIDATION",
);

console.log(
  "============================================================",
);

console.log("");

console.log(
  `Found ${files.length} Knowledge Node file(s).`,
);

console.log("");

for (
  const filePath of files
) {
  const displayedPath =
    relativePath(
      filePath,
    );

  const validation =
    spawnSync(
      process.execPath,
      [
        VALIDATOR_PATH,
        filePath,
      ],
      {
        encoding: "utf8",
      },
    );

  if (
    validation.status !== 0
  ) {
    invalidCount += 1;

    failures.push({
      filePath:
        displayedPath,

      stdout:
        validation.stdout,

      stderr:
        validation.stderr,
    });

    console.log(
      `❌ ${displayedPath}`,
    );

    continue;
  }

  let content;

  try {
    content =
      JSON.parse(
        fs.readFileSync(
          filePath,
          "utf8",
        ),
      );
  } catch (error) {
    invalidCount += 1;

    failures.push({
      filePath:
        displayedPath,

      stdout: "",

      stderr:
        error instanceof Error
          ? error.message
          : String(error),
    });

    console.log(
      `❌ ${displayedPath}`,
    );

    continue;
  }

  validCount += 1;

  console.log(
    `✅ ${displayedPath}`,
  );

  incrementMap(
    domainCounts,
    content.domain,
  );

  incrementMap(
    difficultyCounts,
    content.difficulty,
  );

  incrementMap(
    importanceCounts,
    content.importance,
  );

  sourceCount +=
    Array.isArray(
      content.sources,
    )
      ? content.sources.length
      : 0;

  interactionCount +=
    Array.isArray(
      content.interactions,
    )
      ? content.interactions.length
      : 0;

  if (
    content.editorial_review
      ?.status ===
    "approved"
  ) {
    approvedCount += 1;
  }

  if (
    content.editorial_review
      ?.status ===
    "pending"
  ) {
    pendingCount += 1;
  }
}

// ------------------------------------------------------------
// Coverage report
// ------------------------------------------------------------

console.log("");
console.log(
  "============================================================",
);

console.log(
  "📊 CONTENT COVERAGE",
);

console.log(
  "============================================================",
);

console.log("");

console.log(
  `Knowledge Nodes : ${files.length}`,
);

console.log(
  `Valid           : ${validCount}`,
);

console.log(
  `Invalid         : ${invalidCount}`,
);

console.log(
  `Sources         : ${sourceCount}`,
);

console.log(
  `Interactions    : ${interactionCount}`,
);

console.log("");

console.log(
  "Editorial:",
);

console.log(
  `  Approved : ${approvedCount}`,
);

console.log(
  `  Pending  : ${pendingCount}`,
);

console.log("");

console.log(
  "Domains:",
);

for (
  const domain of
  DOMAIN_ORDER
) {
  console.log(
    `  ${domain.padEnd(
      26,
      " ",
    )}${domainCounts.get(
      domain,
    ) ?? 0}`,
  );
}

console.log("");

console.log(
  "Difficulty:",
);

for (
  let difficulty = 1;
  difficulty <= 5;
  difficulty += 1
) {
  console.log(
    `  Level ${difficulty}: ${
      difficultyCounts.get(
        difficulty,
      ) ?? 0
    }`,
  );
}

console.log("");

console.log(
  "Importance:",
);

for (
  let importance = 1;
  importance <= 5;
  importance += 1
) {
  console.log(
    `  Level ${importance}: ${
      importanceCounts.get(
        importance,
      ) ?? 0
    }`,
  );
}

// ------------------------------------------------------------
// Failures
// ------------------------------------------------------------

if (
  failures.length > 0
) {
  console.log("");
  console.log(
    "============================================================",
  );

  console.log(
    "❌ VALIDATION FAILURES",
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
      failure.filePath,
    );

    const output = [
      failure.stdout,
      failure.stderr,
    ]
      .filter(Boolean)
      .join("\n")
      .trim();

    if (output) {
      console.log(output);
    }
  }

  console.log("");
  console.error(
    `❌ ${invalidCount} Knowledge Node(s) failed validation.`,
  );

  process.exit(1);
}

// ------------------------------------------------------------
// Success
// ------------------------------------------------------------

console.log("");
console.log(
  "============================================================",
);

console.log(
  `✅ ALL CONTENT VALID — ${validCount} Knowledge Node(s)`,
);

console.log(
  "============================================================",
);

console.log("");