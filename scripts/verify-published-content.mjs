import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

// ============================================================
// Culture Point G — Published Content Verification
// ============================================================
//
// Usage:
//
// node scripts/verify-published-content.mjs
//
// Checks approved JSON content against Supabase:
// - Knowledge Node exists
// - Knowledge Node is validated
// - interactions exist and are validated
// - sources exist
//
// Read-only. No database writes.
// ============================================================

// ------------------------------------------------------------
// Env
// ------------------------------------------------------------

try {
  if (typeof process.loadEnvFile === "function") {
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
  process.env.NEXT_PUBLIC_SUPABASE_URL;

const SUPABASE_SECRET_KEY =
  process.env.SUPABASE_SECRET_KEY;

if (
  !SUPABASE_URL ||
  !SUPABASE_SECRET_KEY
) {
  console.error(
    "❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY.",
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
  const result = [];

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

// ------------------------------------------------------------
// Preflight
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

const files =
  findJsonFiles(
    CONTENT_ROOT,
  ).sort();

const approvedFiles = [];

for (
  const filePath of files
) {
  const content =
    loadJson(
      filePath,
    );

  if (
    content.editorial_review
      ?.status ===
    "approved"
  ) {
    approvedFiles.push({
      filePath,
      content,
    });
  }
}

if (
  approvedFiles.length ===
  0
) {
  console.error(
    "❌ No approved Knowledge Nodes found.",
  );

  process.exit(1);
}

// ------------------------------------------------------------
// Verification
// ------------------------------------------------------------

let successCount = 0;
let failureCount = 0;

let expectedInteractions = 0;
let verifiedInteractions = 0;

let expectedSources = 0;
let verifiedSources = 0;

const failures = [];

console.log("");
console.log(
  "============================================================",
);

console.log(
  "🔎 CULTURE POINT G — PUBLISHED CONTENT VERIFICATION",
);

console.log(
  "============================================================",
);

console.log("");

console.log(
  `Approved JSON nodes: ${approvedFiles.length}`,
);

console.log("");

for (
  const {
    filePath,
    content,
  } of approvedFiles
) {
  const label =
    relativePath(
      filePath,
    );

  const nodeFailures = [];

  // ----------------------------------------------------------
  // Knowledge Node
  // ----------------------------------------------------------

  const {
    data: nodes,
    error: nodeError,
  } =
    await supabase
      .from(
        "knowledge_nodes",
      )
      .select(
        "id, slug, title, validation_status",
      )
      .eq(
        "slug",
        content.slug,
      );

  if (nodeError) {
    nodeFailures.push(
      `DB error loading Knowledge Node: ${nodeError.message}`,
    );
  } else if (
    !nodes ||
    nodes.length === 0
  ) {
    nodeFailures.push(
      "Knowledge Node missing from database.",
    );
  } else if (
    nodes.length > 1
  ) {
    nodeFailures.push(
      `Duplicate Knowledge Node slug in database (${nodes.length} rows).`,
    );
  } else {
    const node =
      nodes[0];

    if (
      node.validation_status !==
      "validated"
    ) {
      nodeFailures.push(
        `Knowledge Node status is "${node.validation_status}", expected "validated".`,
      );
    }

    // --------------------------------------------------------
    // Interactions
    // --------------------------------------------------------

    const expected =
      Array.isArray(
        content.interactions,
      )
        ? content.interactions
        : [];

    expectedInteractions +=
      expected.length;

    const {
      data: dbInteractions,
      error: interactionError,
    } =
      await supabase
        .from(
          "interactions",
        )
        .select(
          "id, slug, validation_status",
        )
        .eq(
          "knowledge_node_id",
          node.id,
        );

    if (
      interactionError
    ) {
      nodeFailures.push(
        `DB error loading interactions: ${interactionError.message}`,
      );
    } else {
      const bySlug =
        new Map(
          (
            dbInteractions ??
            []
          ).map(
            (interaction) => [
              interaction.slug,
              interaction,
            ],
          ),
        );

      for (
        const expectedInteraction of
        expected
      ) {
        const dbInteraction =
          bySlug.get(
            expectedInteraction.slug,
          );

        if (
          !dbInteraction
        ) {
          nodeFailures.push(
            `Interaction missing: ${expectedInteraction.slug}`,
          );

          continue;
        }

        if (
          dbInteraction.validation_status !==
          "validated"
        ) {
          nodeFailures.push(
            `Interaction "${expectedInteraction.slug}" status is "${dbInteraction.validation_status}", expected "validated".`,
          );

          continue;
        }

        verifiedInteractions += 1;
      }
    }

    // --------------------------------------------------------
    // Sources
    // --------------------------------------------------------

    const expectedNodeSources =
      Array.isArray(
        content.sources,
      )
        ? content.sources
        : [];

    expectedSources +=
      expectedNodeSources.length;

    const {
      data: dbSources,
      error: sourceError,
    } =
      await supabase
        .from(
          "knowledge_node_sources",
        )
        .select(
          "id, url",
        )
        .eq(
          "knowledge_node_id",
          node.id,
        );

    if (
      sourceError
    ) {
      nodeFailures.push(
        `DB error loading sources: ${sourceError.message}`,
      );
    } else {
      const sourceUrls =
        new Set(
          (
            dbSources ??
            []
          ).map(
            (source) =>
              source.url,
          ),
        );

      for (
        const expectedSource of
        expectedNodeSources
      ) {
        if (
          !sourceUrls.has(
            expectedSource.url,
          )
        ) {
          nodeFailures.push(
            `Source missing: ${expectedSource.url}`,
          );

          continue;
        }

        verifiedSources += 1;
      }
    }
  }

  // ----------------------------------------------------------
  // Result
  // ----------------------------------------------------------

  if (
    nodeFailures.length ===
    0
  ) {
    successCount += 1;

    console.log(
      `✅ ${content.title}`,
    );
  } else {
    failureCount += 1;

    console.log(
      `❌ ${content.title}`,
    );

    failures.push({
      label,
      title:
        content.title,
      errors:
        nodeFailures,
    });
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
  "📊 VERIFICATION REPORT",
);

console.log(
  "============================================================",
);

console.log("");

console.log(
  `Approved JSON nodes : ${approvedFiles.length}`,
);

console.log(
  `Verified nodes      : ${successCount}`,
);

console.log(
  `Failed nodes        : ${failureCount}`,
);

console.log("");

console.log(
  `Interactions        : ${verifiedInteractions}/${expectedInteractions}`,
);

console.log(
  `Sources             : ${verifiedSources}/${expectedSources}`,
);

if (
  failures.length > 0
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
      `${failure.title}`,
    );

    console.log(
      failure.label,
    );

    for (
      const error of
      failure.errors
    ) {
      console.log(
        `  - ${error}`,
      );
    }
  }

  console.log("");
  console.error(
    "❌ Published content verification failed.",
  );

  process.exit(1);
}

console.log("");
console.log(
  "============================================================",
);

console.log(
  "✅ ALL APPROVED CONTENT IS PUBLISHED AND CONSISTENT",
);

console.log(
  "============================================================",
);

console.log("");