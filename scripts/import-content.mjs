import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

import { createClient } from "@supabase/supabase-js";

// ============================================================
// Culture Point G — Content Importer V1
// ============================================================
//
// Usage:
//
// Dry run:
// node scripts/import-content.mjs <file.json> --dry-run
//
// Import as draft:
// node scripts/import-content.mjs <file.json>
//
// Explicit publication:
// node scripts/import-content.mjs <file.json> --publish
//
// Principles:
// - validate before importing
// - idempotent
// - private solutions stay private
// - default status = draft
// - never accidentally downgrade validated content
// ============================================================

// ------------------------------------------------------------
// CLI
// ------------------------------------------------------------

const args = process.argv.slice(2);

const fileArg = args.find(
  (arg) => !arg.startsWith("--"),
);

const dryRun = args.includes("--dry-run");
const publish = args.includes("--publish");

if (!fileArg) {
  console.error(
    "Usage: node scripts/import-content.mjs <content-file.json> [--dry-run] [--publish]",
  );

  process.exit(1);
}

const filePath = path.resolve(
  process.cwd(),
  fileArg,
);

// ------------------------------------------------------------
// Files
// ------------------------------------------------------------

if (!fs.existsSync(filePath)) {
  console.error(
    `❌ File not found: ${fileArg}`,
  );

  process.exit(1);
}

// ------------------------------------------------------------
// 1. Run structural validator first
// ------------------------------------------------------------

const validatorPath = path.resolve(
  process.cwd(),
  "scripts/validate-content.mjs",
);

if (!fs.existsSync(validatorPath)) {
  console.error(
    "❌ scripts/validate-content.mjs not found",
  );

  process.exit(1);
}

console.log("");
console.log("🔎 Validating content...");
console.log("");

const validationResult = spawnSync(
  process.execPath,
  [
    validatorPath,
    filePath,
  ],
  {
    stdio: "inherit",
  },
);

if (validationResult.status !== 0) {
  console.error("");
  console.error(
    "❌ Import aborted because content validation failed.",
  );

  process.exit(
    validationResult.status ?? 1,
  );
}

// ------------------------------------------------------------
// 2. Parse content
// ------------------------------------------------------------

const content = JSON.parse(
  fs.readFileSync(
    filePath,
    "utf8",
  ),
);

// ------------------------------------------------------------
// 3. Environment
// ------------------------------------------------------------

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
  // Environment variables may already be loaded.
}

const supabaseUrl =
  process.env
    .NEXT_PUBLIC_SUPABASE_URL;

const supabaseSecretKey =
  process.env
    .SUPABASE_SECRET_KEY;

if (
  !supabaseUrl ||
  !supabaseSecretKey
) {
  console.error("");
  console.error(
    "❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY.",
  );

  console.error(
    "The importer expects them in .env.local.",
  );

  process.exit(1);
}

// ------------------------------------------------------------
// 4. Admin client
// ------------------------------------------------------------

const supabase = createClient(
  supabaseUrl,
  supabaseSecretKey,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  },
);

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      "",
    )
    .toLowerCase()
    .replace(
      /['’]/g,
      "-",
    )
    .replace(
      /[^a-z0-9]+/g,
      "-",
    )
    .replace(
      /^-+|-+$/g,
      "",
    )
    .replace(
      /-+/g,
      "-",
    );
}

function interactionTypeToDb(
  type,
) {
  switch (type) {
    case "QCM":
      return "qcm";

    case "TRUE_FALSE":
      return "true_false";

    case "SHORT_ANSWER":
      return "short_answer";

    default:
      throw new Error(
        `Unsupported interaction type: ${type}`,
      );
  }
}

function buildPublicPayload(
  interaction,
) {
  switch (
    interaction.type
  ) {
    case "QCM":
      return {
        options:
          interaction.options.map(
            (option) => ({
              id: option.id,
              label:
                option.text,
            }),
          ),
      };

    case "TRUE_FALSE":
      return {};

    case "SHORT_ANSWER":
      return {};

    default:
      throw new Error(
        `Unsupported interaction type: ${interaction.type}`,
      );
  }
}

function buildSolutionPayload(
  interaction,
) {
  switch (
    interaction.type
  ) {
    case "QCM":
      return {
        correct_option_id:
          interaction.solution
            .correct_option_id,
      };

    case "TRUE_FALSE":
      return {
        value:
          interaction.solution
            .correct,
      };

    case "SHORT_ANSWER":
      return {
        accepted_answers:
          interaction.solution
            .accepted_answers,
      };

    default:
      throw new Error(
        `Unsupported interaction type: ${interaction.type}`,
      );
  }
}

function targetStatus(
  existingStatus,
) {
  if (publish) {
    return "validated";
  }

  // Never downgrade already-published content
  // simply because the importer is run again
  // without --publish.

  if (
    existingStatus ===
    "validated"
  ) {
    return "validated";
  }

  return "draft";
}

async function requireDomain() {
  const {
    data,
    error,
  } = await supabase
    .from("domains")
    .select(
      "id, slug, name",
    )
    .eq(
      "name",
      content.domain,
    )
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      `Domain not found: ${content.domain}`,
    );
  }

  return data;
}

async function findTheme(
  domainId,
  slug,
) {
  const {
    data,
    error,
  } = await supabase
    .from("themes")
    .select(
      "id, slug, name",
    )
    .eq(
      "domain_id",
      domainId,
    )
    .eq(
      "slug",
      slug,
    )
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

async function findChapter(
  themeId,
  slug,
) {
  const {
    data,
    error,
  } = await supabase
    .from("chapters")
    .select(
      "id, slug, name",
    )
    .eq(
      "theme_id",
      themeId,
    )
    .eq(
      "slug",
      slug,
    )
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

async function findKnowledgeNode(
  chapterId,
) {
  const {
    data,
    error,
  } = await supabase
    .from(
      "knowledge_nodes",
    )
    .select(
      "id, slug, title, validation_status",
    )
    .eq(
      "chapter_id",
      chapterId,
    )
    .eq(
      "slug",
      content.slug,
    )
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

async function findInteraction(
  knowledgeNodeId,
  slug,
) {
  const {
    data,
    error,
  } = await supabase
    .from("interactions")
    .select(
      "id, slug, validation_status",
    )
    .eq(
      "knowledge_node_id",
      knowledgeNodeId,
    )
    .eq(
      "slug",
      slug,
    )
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

// ------------------------------------------------------------
// Dry-run
// ------------------------------------------------------------

async function runDryRun() {
  const domain =
    await requireDomain();

  const themeSlug =
    slugify(
      content.theme,
    );

  const chapterSlug =
    slugify(
      content.chapter,
    );

  const existingTheme =
    await findTheme(
      domain.id,
      themeSlug,
    );

  let existingChapter =
    null;

  if (existingTheme) {
    existingChapter =
      await findChapter(
        existingTheme.id,
        chapterSlug,
      );
  }

  let existingNode =
    null;

  if (existingChapter) {
    existingNode =
      await findKnowledgeNode(
        existingChapter.id,
      );
  }

  console.log("");
  console.log(
    "============================================================",
  );

  console.log(
    "🧪 CONTENT IMPORT — DRY RUN",
  );

  console.log(
    "============================================================",
  );

  console.log("");

  console.log(
    `Knowledge: ${content.title}`,
  );

  console.log(
    `Domain: ${content.domain}`,
  );

  console.log(
    `Theme: ${content.theme}`,
  );

  console.log(
    `Chapter: ${content.chapter}`,
  );

  console.log(
    `Target status: ${
      publish
        ? "validated"
        : "draft"
    }`,
  );

  console.log("");

  console.log(
    "Plan:",
  );

  console.log(
    `  Domain       → existing (${domain.name})`,
  );

  console.log(
    `  Theme        → ${
      existingTheme
        ? "update existing"
        : "create"
    } (${themeSlug})`,
  );

  console.log(
    `  Chapter      → ${
      existingChapter
        ? "update existing"
        : "create"
    } (${chapterSlug})`,
  );

  console.log(
    `  Knowledge    → ${
      existingNode
        ? "update existing"
        : "create"
    } (${content.slug})`,
  );

  console.log(
    `  Sources      → ${content.sources.length}`,
  );

  console.log(
    `  Interactions → ${content.interactions.length}`,
  );

  if (existingNode) {
    console.log("");

    console.log(
      "Interaction plan:",
    );

    for (
      const interaction of
      content.interactions
    ) {
      const existing =
        await findInteraction(
          existingNode.id,
          interaction.slug,
        );

      console.log(
        `  - ${interaction.slug} → ${
          existing
            ? "update existing"
            : "create"
        }`,
      );
    }
  } else {
    console.log("");

    console.log(
      "Interaction plan:",
    );

    for (
      const interaction of
      content.interactions
    ) {
      console.log(
        `  - ${interaction.slug} → create`,
      );
    }
  }

  console.log("");
  console.log(
    "✅ Dry run complete. No database changes were made.",
  );
}

// ------------------------------------------------------------
// Actual import
// ------------------------------------------------------------

async function ensureTheme(
  domain,
) {
  const slug =
    slugify(
      content.theme,
    );

  const existing =
    await findTheme(
      domain.id,
      slug,
    );

  if (existing) {
    const {
      data,
      error,
    } = await supabase
      .from("themes")
      .update({
        name:
          content.theme,
      })
      .eq(
        "id",
        existing.id,
      )
      .select(
        "id, slug, name",
      )
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  const {
    data,
    error,
  } = await supabase
    .from("themes")
    .insert({
      domain_id:
        domain.id,

      slug,

      name:
        content.theme,
    })
    .select(
      "id, slug, name",
    )
    .single();

  if (error) {
    throw error;
  }

  return data;
}

async function ensureChapter(
  theme,
) {
  const slug =
    slugify(
      content.chapter,
    );

  const existing =
    await findChapter(
      theme.id,
      slug,
    );

  if (existing) {
    const {
      data,
      error,
    } = await supabase
      .from("chapters")
      .update({
        name:
          content.chapter,
      })
      .eq(
        "id",
        existing.id,
      )
      .select(
        "id, slug, name",
      )
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  const {
    data,
    error,
  } = await supabase
    .from("chapters")
    .insert({
      theme_id:
        theme.id,

      slug,

      name:
        content.chapter,
    })
    .select(
      "id, slug, name",
    )
    .single();

  if (error) {
    throw error;
  }

  return data;
}

async function ensureKnowledgeNode(
  chapter,
) {
  const existing =
    await findKnowledgeNode(
      chapter.id,
    );

  const payload = {
    chapter_id:
      chapter.id,

    slug:
      content.slug,

    title:
      content.title,

    // Keep description populated for backwards compatibility
    // with older app surfaces.
    description:
      content.core_idea,

    knowledge_type:
      content.knowledge_type,

    base_difficulty:
      content.difficulty,

    importance:
      content.importance,

    validation_status:
      targetStatus(
        existing
          ?.validation_status,
      ),

    core_idea:
      content.core_idea,

    explanation:
      content.explanation,

    context:
      content.context,

    why_it_matters:
      content.why_it_matters,

    memory_hook:
      content.memory_hook ??
      null,
  };

  if (existing) {
    const {
      data,
      error,
    } = await supabase
      .from(
        "knowledge_nodes",
      )
      .update(
        payload,
      )
      .eq(
        "id",
        existing.id,
      )
      .select(
        "id, slug, title, validation_status",
      )
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  const {
    data,
    error,
  } = await supabase
    .from(
      "knowledge_nodes",
    )
    .insert(
      payload,
    )
    .select(
      "id, slug, title, validation_status",
    )
    .single();

  if (error) {
    throw error;
  }

  return data;
}

async function ensureSources(
  knowledgeNode,
) {
  for (
    const source of
    content.sources
  ) {
    const {
      data: existing,
      error: findError,
    } = await supabase
      .from(
        "knowledge_node_sources",
      )
      .select("id")
      .eq(
        "knowledge_node_id",
        knowledgeNode.id,
      )
      .eq(
        "url",
        source.url,
      )
      .maybeSingle();

    if (findError) {
      throw findError;
    }

    const payload = {
      knowledge_node_id:
        knowledgeNode.id,

      title:
        source.title,

      publisher:
        source.publisher,

      url:
        source.url,

      accessed_at:
        source.accessed_at,
    };

    if (existing) {
      const {
        error,
      } = await supabase
        .from(
          "knowledge_node_sources",
        )
        .update(
          payload,
        )
        .eq(
          "id",
          existing.id,
        );

      if (error) {
        throw error;
      }
    } else {
      const {
        error,
      } = await supabase
        .from(
          "knowledge_node_sources",
        )
        .insert(
          payload,
        );

      if (error) {
        throw error;
      }
    }
  }
}

async function ensureInteraction(
  knowledgeNode,
  interaction,
) {
  const existing =
    await findInteraction(
      knowledgeNode.id,
      interaction.slug,
    );

  const payload = {
    knowledge_node_id:
      knowledgeNode.id,

    slug:
      interaction.slug,

    interaction_type:
      interactionTypeToDb(
        interaction.type,
      ),

    prompt:
      interaction.prompt,

    public_payload:
      buildPublicPayload(
        interaction,
      ),

    base_difficulty:
      interaction.difficulty,

    validation_status:
      targetStatus(
        existing
          ?.validation_status,
      ),
  };

  let savedInteraction;

  if (existing) {
    const {
      data,
      error,
    } = await supabase
      .from(
        "interactions",
      )
      .update(
        payload,
      )
      .eq(
        "id",
        existing.id,
      )
      .select(
        "id, slug, validation_status",
      )
      .single();

    if (error) {
      throw error;
    }

    savedInteraction =
      data;
  } else {
    const {
      data,
      error,
    } = await supabase
      .from(
        "interactions",
      )
      .insert(
        payload,
      )
      .select(
        "id, slug, validation_status",
      )
      .single();

    if (error) {
      throw error;
    }

    savedInteraction =
      data;
  }

  // --------------------------------------------------------
  // PRIVATE solution
  // --------------------------------------------------------

  const solutionPayload = {
    interaction_id:
      savedInteraction.id,

    solution_payload:
      buildSolutionPayload(
        interaction,
      ),

    explanation:
      interaction.correction,
  };

  const {
    error: solutionError,
  } = await supabase
    .from(
      "interaction_solutions",
    )
    .upsert(
      solutionPayload,
      {
        onConflict:
          "interaction_id",
      },
    );

  if (solutionError) {
    throw solutionError;
  }

  return savedInteraction;
}

async function runImport() {
  console.log("");
  console.log(
    "============================================================",
  );

  console.log(
    "📦 CULTURE POINT G — CONTENT IMPORT",
  );

  console.log(
    "============================================================",
  );

  console.log("");

  const domain =
    await requireDomain();

  console.log(
    `✓ Domain: ${domain.name}`,
  );

  const theme =
    await ensureTheme(
      domain,
    );

  console.log(
    `✓ Theme: ${theme.name}`,
  );

  const chapter =
    await ensureChapter(
      theme,
    );

  console.log(
    `✓ Chapter: ${chapter.name}`,
  );

  const knowledgeNode =
    await ensureKnowledgeNode(
      chapter,
    );

  console.log(
    `✓ Knowledge Node: ${knowledgeNode.title}`,
  );

  console.log(
    `  Status: ${knowledgeNode.validation_status}`,
  );

  await ensureSources(
    knowledgeNode,
  );

  console.log(
    `✓ Sources: ${content.sources.length}`,
  );

  let interactionCount =
    0;

  for (
    const interaction of
    content.interactions
  ) {
    const saved =
      await ensureInteraction(
        knowledgeNode,
        interaction,
      );

    interactionCount +=
      1;

    console.log(
      `✓ Interaction: ${saved.slug}`,
    );
  }

  console.log("");
  console.log(
    "------------------------------------------------------------",
  );

  console.log(
    "✅ Import complete",
  );

  console.log(
    "------------------------------------------------------------",
  );

  console.log(
    `Knowledge Node ID: ${knowledgeNode.id}`,
  );

  console.log(
    `Status: ${knowledgeNode.validation_status}`,
  );

  console.log(
    `Sources: ${content.sources.length}`,
  );

  console.log(
    `Interactions: ${interactionCount}`,
  );

  console.log("");

  if (!publish) {
    console.log(
      "ℹ️ Content remains in DRAFT.",
    );

    console.log(
      "   Use --publish only after editorial validation.",
    );
  }
}

// ------------------------------------------------------------
// Main
// ------------------------------------------------------------

try {
  if (dryRun) {
    await runDryRun();
  } else {
    await runImport();
  }
} catch (error) {
  console.error("");
  console.error(
    "❌ Content import failed",
  );

  console.error(
    error instanceof Error
      ? error.message
      : error,
  );

  process.exit(1);
}