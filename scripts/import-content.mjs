import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

import { createClient } from "@supabase/supabase-js";

// ============================================================
// Eurésia — Content Importer V1
// ============================================================
//
// Dry run:
// node scripts/import-content.mjs <file.json> --dry-run
//
// Draft import:
// node scripts/import-content.mjs <file.json>
//
// Publication:
// node scripts/import-content.mjs <file.json> --publish
//
// Publication requires:
// editorial_review.status === "approved"
// ============================================================

const args =
  process.argv.slice(2);

const fileArg =
  args.find(
    (arg) =>
      !arg.startsWith("--"),
  );

const dryRun =
  args.includes("--dry-run");

const publish =
  args.includes("--publish");

if (!fileArg) {
  console.error(
    "Usage: node scripts/import-content.mjs <content-file.json> [--dry-run] [--publish]",
  );

  process.exit(1);
}

const filePath =
  path.resolve(
    process.cwd(),
    fileArg,
  );

if (
  !fs.existsSync(
    filePath,
  )
) {
  console.error(
    `❌ File not found: ${fileArg}`,
  );

  process.exit(1);
}

// ------------------------------------------------------------
// 1. Structural validation
// ------------------------------------------------------------

const validatorPath =
  path.resolve(
    process.cwd(),
    "scripts/validate-content.mjs",
  );

if (
  !fs.existsSync(
    validatorPath,
  )
) {
  console.error(
    "❌ scripts/validate-content.mjs not found",
  );

  process.exit(1);
}

console.log("");
console.log(
  "🔎 Validating content...",
);
console.log("");

const validationResult =
  spawnSync(
    process.execPath,
    [
      validatorPath,
      filePath,
    ],
    {
      stdio: "inherit",
    },
  );

if (
  validationResult.status !== 0
) {
  console.error("");
  console.error(
    "❌ Import aborted because content validation failed.",
  );

  process.exit(
    validationResult.status ??
      1,
  );
}

// ------------------------------------------------------------
// 2. Parse
// ------------------------------------------------------------

const content =
  JSON.parse(
    fs.readFileSync(
      filePath,
      "utf8",
    ),
  );

// ------------------------------------------------------------
// 3. Publication guard
// ------------------------------------------------------------

function assertPublicationAllowed() {
  if (!publish) {
    return;
  }

  const review =
    content.editorial_review;

  if (
    review?.status !==
    "approved"
  ) {
    throw new Error(
      "Publication refused: editorial_review.status must be approved.",
    );
  }

  if (
    typeof review.reviewed_by !==
      "string" ||
    review.reviewed_by
      .trim()
      .length === 0
  ) {
    throw new Error(
      "Publication refused: editorial_review.reviewed_by is missing.",
    );
  }

  if (
    typeof review.reviewed_at !==
      "string" ||
    review.reviewed_at
      .trim()
      .length === 0
  ) {
    throw new Error(
      "Publication refused: editorial_review.reviewed_at is missing.",
    );
  }
}

try {
  assertPublicationAllowed();
} catch (error) {
  console.error("");
  console.error(
    "🚫 EDITORIAL PUBLICATION BLOCKED",
  );

  console.error(
    error instanceof Error
      ? error.message
      : error,
  );

  console.error("");
  console.error(
    "Content can still be imported as draft.",
  );

  process.exit(1);
}

// ------------------------------------------------------------
// 4. Environment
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
  // Environment may already be loaded.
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

  process.exit(1);
}

const supabase =
  createClient(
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
        ...(interaction.solution.answer_kind !== undefined
          ? { answer_kind: interaction.solution.answer_kind } : {}),
        ...(interaction.solution.typo_tolerant_answers !== undefined
          ? { typo_tolerant_answers: interaction.solution.typo_tolerant_answers } : {}),
      };

    default:
      throw new Error(
        `Unsupported interaction type: ${interaction.type}`,
      );
  }
}

function targetStatus() {
  return publish
    ? "validated"
    : "draft";
}

// ------------------------------------------------------------
// Finders
// ------------------------------------------------------------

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
// Taxonomy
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
    return existing;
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
    return existing;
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

// ------------------------------------------------------------
// Knowledge Node
// ------------------------------------------------------------

async function ensureKnowledgeNode(
  chapter,
  existing,
) {
  const payload = {
    chapter_id:
      chapter.id,

    slug:
      content.slug,

    title:
      content.title,

    description:
      content.core_idea,

    knowledge_type:
      content.knowledge_type,

    base_difficulty:
      content.difficulty,

    importance:
      content.importance,

    validation_status:
      targetStatus(),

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
    if (
      existing.validation_status ===
        "validated" &&
      !publish
    ) {
      throw new Error(
        "This Knowledge Node is already published. Draft import refused to prevent unreviewed changes to live content. Approve the new version and use --publish.",
      );
    }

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

// ------------------------------------------------------------
// Sources
// ------------------------------------------------------------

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

// ------------------------------------------------------------
// Interactions
// ------------------------------------------------------------

async function ensureInteraction(
  knowledgeNode,
  interaction,
) {
  const existing =
    await findInteraction(
      knowledgeNode.id,
      interaction.slug,
    );

  if (
    existing?.validation_status ===
      "validated" &&
    !publish
  ) {
    throw new Error(
      `Interaction "${interaction.slug}" is already published. Draft modification refused.`,
    );
  }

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
      targetStatus(),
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

// ------------------------------------------------------------
// Resolve existing structure
// ------------------------------------------------------------

async function resolveExisting() {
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

  const theme =
    await findTheme(
      domain.id,
      themeSlug,
    );

  let chapter =
    null;

  if (theme) {
    chapter =
      await findChapter(
        theme.id,
        chapterSlug,
      );
  }

  let knowledgeNode =
    null;

  if (chapter) {
    knowledgeNode =
      await findKnowledgeNode(
        chapter.id,
      );
  }

  return {
    domain,
    theme,
    chapter,
    knowledgeNode,
    themeSlug,
    chapterSlug,
  };
}

// ------------------------------------------------------------
// Dry run
// ------------------------------------------------------------

async function runDryRun() {
  const state =
    await resolveExisting();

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
    `Editorial review: ${content.editorial_review.status}`,
  );

  console.log(
    `Target status: ${
      publish
        ? "validated"
        : "draft"
    }`,
  );

  console.log("");

  console.log("Plan:");

  console.log(
    `  Domain       → existing (${state.domain.name})`,
  );

  console.log(
    `  Theme        → ${
      state.theme
        ? "existing"
        : "create"
    } (${state.themeSlug})`,
  );

  console.log(
    `  Chapter      → ${
      state.chapter
        ? "existing"
        : "create"
    } (${state.chapterSlug})`,
  );

  console.log(
    `  Knowledge    → ${
      state.knowledgeNode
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

  if (
    state.knowledgeNode
      ?.validation_status ===
      "validated" &&
    !publish
  ) {
    console.log("");
    console.log(
      "🚫 Existing Knowledge Node is already published.",
    );

    console.log(
      "   A normal draft import would be refused.",
    );
  }

  console.log("");
  console.log(
    "✅ Dry run complete. No database changes were made.",
  );
}

// ------------------------------------------------------------
// Import
// ------------------------------------------------------------

async function runImport() {
  console.log("");
  console.log(
    "============================================================",
  );

  console.log(
    "📦 EURÉSIA — CONTENT IMPORT",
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

  const existingNode =
    await findKnowledgeNode(
      chapter.id,
    );

  const knowledgeNode =
    await ensureKnowledgeNode(
      chapter,
      existingNode,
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

    interactionCount += 1;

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
    `Editorial review: ${content.editorial_review.status}`,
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
      "   Editorial approval is required before --publish.",
    );
  } else {
    console.log(
      `🚀 Published after review by ${content.editorial_review.reviewed_by}.`,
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
