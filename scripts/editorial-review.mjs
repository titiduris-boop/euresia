import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

// ============================================================
// Culture Point G — Editorial Review CLI
// ============================================================
//
// List pending content:
//
// node scripts/editorial-review.mjs --list
//
// Approve ONE human-reviewed Knowledge Node:
//
// node scripts/editorial-review.mjs \
//   --approve chute-constantinople-1453 \
//   --reviewer TitouanP
//
// IMPORTANT:
// This script does not fact-check content.
// Approval means a human has completed the editorial review.
// ============================================================

const CONTENT_ROOT = path.resolve(
  process.cwd(),
  "content/nodes",
);

const VALIDATOR_PATH = path.resolve(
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
// Args
// ------------------------------------------------------------

const args = process.argv.slice(2);

function getArgValue(flag) {
  const index = args.indexOf(flag);

  if (index === -1) {
    return null;
  }

  return args[index + 1] ?? null;
}

const listMode = args.includes("--list");

const approveSlug =
  getArgValue("--approve");

const reviewer =
  getArgValue("--reviewer");

// ------------------------------------------------------------
// Usage
// ------------------------------------------------------------

function printUsage() {
  console.log("");
  console.log("Usage:");
  console.log("");

  console.log(
    "  node scripts/editorial-review.mjs --list",
  );

  console.log("");

  console.log(
    "  node scripts/editorial-review.mjs --approve SLUG --reviewer REVIEWER",
  );

  console.log("");

  console.log("Example:");

  console.log(
    "  node scripts/editorial-review.mjs --approve chute-constantinople-1453 --reviewer TitouanP",
  );

  console.log("");
}

if (
  !listMode &&
  !approveSlug
) {
  printUsage();
  process.exit(1);
}

if (
  listMode &&
  approveSlug
) {
  console.error(
    "❌ Choose either --list or --approve, not both.",
  );

  process.exit(1);
}

if (
  approveSlug &&
  !reviewer
) {
  console.error(
    "❌ --reviewer is required when approving content.",
  );

  printUsage();
  process.exit(1);
}

// ------------------------------------------------------------
// Preflight
// ------------------------------------------------------------

if (
  !fs.existsSync(
    CONTENT_ROOT,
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

function relativePath(
  filePath,
) {
  return path.relative(
    process.cwd(),
    filePath,
  );
}

function loadFile(
  filePath,
) {
  return JSON.parse(
    fs.readFileSync(
      filePath,
      "utf8",
    ),
  );
}

function today() {
  return new Date()
    .toISOString()
    .slice(0, 10);
}

function validateFile(
  filePath,
) {
  return spawnSync(
    process.execPath,
    [
      VALIDATOR_PATH,
      filePath,
    ],
    {
      encoding: "utf8",
    },
  );
}

// ------------------------------------------------------------
// Load library
// ------------------------------------------------------------

const files =
  findJsonFiles(
    CONTENT_ROOT,
  ).sort();

const nodes = [];

for (
  const filePath of files
) {
  try {
    nodes.push({
      filePath,
      content:
        loadFile(
          filePath,
        ),
    });
  } catch (error) {
    console.error(
      `❌ Invalid JSON: ${relativePath(
        filePath,
      )}`,
    );

    console.error(
      error instanceof Error
        ? error.message
        : String(error),
    );

    process.exit(1);
  }
}

// ============================================================
// LIST
// ============================================================

if (listMode) {
  const pending =
    nodes.filter(
      ({ content }) =>
        content.editorial_review
          ?.status ===
        "pending",
    );

  const approved =
    nodes.filter(
      ({ content }) =>
        content.editorial_review
          ?.status ===
        "approved",
    );

  console.log("");
  console.log(
    "============================================================",
  );

  console.log(
    "📝 CULTURE POINT G — EDITORIAL QUEUE",
  );

  console.log(
    "============================================================",
  );

  console.log("");

  console.log(
    `Pending : ${pending.length}`,
  );

  console.log(
    `Approved: ${approved.length}`,
  );

  console.log("");

  for (
    const domain of
    DOMAIN_ORDER
  ) {
    const domainNodes =
      pending
        .filter(
          ({ content }) =>
            content.domain ===
            domain,
        )
        .sort(
          (a, b) =>
            (
              a.content.difficulty ??
              0
            ) -
              (
                b.content.difficulty ??
                0
              ) ||
            String(
              a.content.title,
            ).localeCompare(
              String(
                b.content.title,
              ),
              "fr",
            ),
        );

    if (
      domainNodes.length ===
      0
    ) {
      continue;
    }

    console.log(
      domain,
    );

    console.log(
      "-".repeat(
        domain.length,
      ),
    );

    for (
      const {
        filePath,
        content,
      } of domainNodes
    ) {
      console.log(
        `🟡 ${content.title}`,
      );

      console.log(
        `   slug       : ${content.slug}`,
      );

      console.log(
        `   difficulty : ${content.difficulty}/5`,
      );

      console.log(
        `   importance : ${content.importance}/5`,
      );

      console.log(
        `   file       : ${relativePath(
          filePath,
        )}`,
      );

      console.log("");
    }
  }

  console.log(
    "Approval command:",
  );

  console.log("");

  console.log(
    "node scripts/editorial-review.mjs --approve SLUG --reviewer TitouanP",
  );

  console.log("");

  process.exit(0);
}

// ============================================================
// APPROVE
// ============================================================

const matches =
  nodes.filter(
    ({ content }) =>
      content.slug ===
      approveSlug,
  );

if (
  matches.length === 0
) {
  console.error(
    `❌ Knowledge Node not found: ${approveSlug}`,
  );

  process.exit(1);
}

if (
  matches.length > 1
) {
  console.error(
    `❌ Duplicate slug detected: ${approveSlug}`,
  );

  console.error("");

  for (
    const match of matches
  ) {
    console.error(
      `- ${relativePath(
        match.filePath,
      )}`,
    );
  }

  process.exit(1);
}

const node =
  matches[0];

const {
  filePath,
  content,
} = node;

const currentStatus =
  content.editorial_review
    ?.status;

if (
  currentStatus ===
  "approved"
) {
  console.log("");
  console.log(
    `✅ Already approved: ${content.title}`,
  );

  console.log(
    `Reviewer: ${content.editorial_review.reviewed_by}`,
  );

  console.log(
    `Date: ${content.editorial_review.reviewed_at}`,
  );

  console.log("");

  process.exit(0);
}

if (
  currentStatus !==
  "pending"
) {
  console.error(
    `❌ Cannot approve status "${currentStatus ?? "unknown"}".`,
  );

  process.exit(1);
}

// ------------------------------------------------------------
// Validate current pending file first
// ------------------------------------------------------------

const preValidation =
  validateFile(
    filePath,
  );

if (
  preValidation.status !==
  0
) {
  console.error("");
  console.error(
    "❌ Structural validation failed before approval.",
  );

  console.error("");

  if (
    preValidation.stdout
  ) {
    console.error(
      preValidation.stdout,
    );
  }

  if (
    preValidation.stderr
  ) {
    console.error(
      preValidation.stderr,
    );
  }

  process.exit(1);
}

// ------------------------------------------------------------
// Create approved version in temporary file
// ------------------------------------------------------------

const approvedContent = {
  ...content,

  editorial_review: {
    status:
      "approved",

    reviewed_by:
      reviewer,

    reviewed_at:
      today(),
  },
};

const temporaryPath =
  `${filePath}.review-tmp`;

fs.writeFileSync(
  temporaryPath,
  `${JSON.stringify(
    approvedContent,
    null,
    2,
  )}\n`,
  "utf8",
);

// ------------------------------------------------------------
// Validate APPROVED version before replacing original
// ------------------------------------------------------------

const approvalValidation =
  validateFile(
    temporaryPath,
  );

if (
  approvalValidation.status !==
  0
) {
  fs.unlinkSync(
    temporaryPath,
  );

  console.error("");
  console.error(
    "❌ Approved version failed validation.",
  );

  console.error(
    "Original file was not modified.",
  );

  console.error("");

  if (
    approvalValidation.stdout
  ) {
    console.error(
      approvalValidation.stdout,
    );
  }

  if (
    approvalValidation.stderr
  ) {
    console.error(
      approvalValidation.stderr,
    );
  }

  process.exit(1);
}

// ------------------------------------------------------------
// Atomic replacement
// ------------------------------------------------------------

fs.renameSync(
  temporaryPath,
  filePath,
);

// ------------------------------------------------------------
// Success
// ------------------------------------------------------------

console.log("");
console.log(
  "============================================================",
);

console.log(
  "✅ EDITORIAL REVIEW APPROVED",
);

console.log(
  "============================================================",
);

console.log("");

console.log(
  `Title    : ${content.title}`,
);

console.log(
  `Slug     : ${content.slug}`,
);

console.log(
  `Reviewer : ${reviewer}`,
);

console.log(
  `Date     : ${today()}`,
);

console.log(
  `File     : ${relativePath(
    filePath,
  )}`,
);

console.log("");

console.log(
  "⚠️ Approval only changes the editorial metadata.",
);

console.log(
  "It does NOT publish the Knowledge Node to the database.",
);

console.log("");