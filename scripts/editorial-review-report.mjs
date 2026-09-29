import fs from "node:fs";
import path from "node:path";

// ============================================================
// Culture Point G — Editorial Review Report
// ============================================================
//
// Usage:
//
// node scripts/editorial-review-report.mjs
//
// Scans content/nodes/**/*.json and generates:
//
// reports/editorial-review-report.md
//
// No database writes.
// No editorial status changes.
// ============================================================

const CONTENT_ROOT = path.resolve(
  process.cwd(),
  "content/nodes",
);

const REPORT_DIRECTORY = path.resolve(
  process.cwd(),
  "reports",
);

const REPORT_PATH = path.join(
  REPORT_DIRECTORY,
  "editorial-review-report.md",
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

function findJsonFiles(directory) {
  const files = [];

  const entries = fs.readdirSync(
    directory,
    {
      withFileTypes: true,
    },
  );

  for (const entry of entries) {
    const fullPath = path.join(
      directory,
      entry.name,
    );

    if (entry.isDirectory()) {
      files.push(
        ...findJsonFiles(fullPath),
      );

      continue;
    }

    if (
      entry.isFile() &&
      entry.name.endsWith(".json")
    ) {
      files.push(fullPath);
    }
  }

  return files;
}

function relativePath(filePath) {
  return path.relative(
    process.cwd(),
    filePath,
  );
}

function safeArray(value) {
  return Array.isArray(value)
    ? value
    : [];
}

function escapeMarkdown(value) {
  return String(value ?? "")
    .replaceAll("|", "\\|")
    .replaceAll("\n", " ")
    .trim();
}

function countBy(items, selector) {
  const counts = new Map();

  for (const item of items) {
    const key = selector(item);

    counts.set(
      key,
      (counts.get(key) ?? 0) + 1,
    );
  }

  return counts;
}

function statusIcon(status) {
  if (status === "approved") {
    return "✅";
  }

  if (status === "pending") {
    return "🟡";
  }

  return "⚠️";
}

// ------------------------------------------------------------
// Preflight
// ------------------------------------------------------------

if (!fs.existsSync(CONTENT_ROOT)) {
  console.error(
    "❌ content/nodes directory not found.",
  );

  process.exit(1);
}

const files = findJsonFiles(
  CONTENT_ROOT,
).sort();

if (files.length === 0) {
  console.error(
    "❌ No Knowledge Node JSON files found.",
  );

  process.exit(1);
}

// ------------------------------------------------------------
// Load
// ------------------------------------------------------------

const nodes = [];
const loadErrors = [];

for (const filePath of files) {
  try {
    const content = JSON.parse(
      fs.readFileSync(
        filePath,
        "utf8",
      ),
    );

    nodes.push({
      filePath,
      relativePath:
        relativePath(filePath),
      content,
    });
  } catch (error) {
    loadErrors.push({
      filePath:
        relativePath(filePath),

      message:
        error instanceof Error
          ? error.message
          : String(error),
    });
  }
}

if (loadErrors.length > 0) {
  console.error("");
  console.error(
    "❌ Unable to build editorial report.",
  );

  console.error("");

  for (const error of loadErrors) {
    console.error(
      `${error.filePath}: ${error.message}`,
    );
  }

  process.exit(1);
}

// ------------------------------------------------------------
// Categorize
// ------------------------------------------------------------

const pending = nodes.filter(
  ({ content }) =>
    content.editorial_review
      ?.status === "pending",
);

const approved = nodes.filter(
  ({ content }) =>
    content.editorial_review
      ?.status === "approved",
);

const unknown = nodes.filter(
  ({ content }) => {
    const status =
      content.editorial_review
        ?.status;

    return (
      status !== "pending" &&
      status !== "approved"
    );
  },
);

const pendingByDomain =
  countBy(
    pending,
    ({ content }) =>
      content.domain ??
      "Unknown",
  );

const allByDomain =
  countBy(
    nodes,
    ({ content }) =>
      content.domain ??
      "Unknown",
  );

// ------------------------------------------------------------
// Markdown report
// ------------------------------------------------------------

const lines = [];

lines.push(
  "# Culture Point G — Editorial Review Report",
);

lines.push("");

lines.push(
  "> Generated automatically from `content/nodes/`.",
);

lines.push("");

lines.push(
  "This report is a human editorial checklist.",
);

lines.push(
  "It does **not** approve or publish content automatically.",
);

lines.push("");

lines.push(
  "## Summary",
);

lines.push("");

lines.push(
  `- Total Knowledge Nodes: **${nodes.length}**`,
);

lines.push(
  `- Pending review: **${pending.length}**`,
);

lines.push(
  `- Approved: **${approved.length}**`,
);

lines.push(
  `- Unknown editorial status: **${unknown.length}**`,
);

lines.push(
  `- Total interactions: **${nodes.reduce(
    (sum, node) =>
      sum +
      safeArray(
        node.content.interactions,
      ).length,
    0,
  )}**`,
);

lines.push(
  `- Total sources: **${nodes.reduce(
    (sum, node) =>
      sum +
      safeArray(
        node.content.sources,
      ).length,
    0,
  )}**`,
);

lines.push("");

lines.push(
  "## Domain coverage",
);

lines.push("");

lines.push(
  "| Domain | Total | Pending |",
);

lines.push(
  "| --- | ---: | ---: |",
);

for (const domain of DOMAIN_ORDER) {
  lines.push(
    `| ${domain} | ${
      allByDomain.get(domain) ?? 0
    } | ${
      pendingByDomain.get(domain) ?? 0
    } |`,
  );
}

lines.push("");

lines.push(
  "## Human review checklist",
);

lines.push("");

lines.push(
  "For every pending Knowledge Node, verify:",
);

lines.push("");

lines.push(
  "- [ ] The `core_idea` is precise and worth learning.",
);

lines.push(
  "- [ ] The explanation is factually correct and understandable.",
);

lines.push(
  "- [ ] The context adds useful understanding rather than filler.",
);

lines.push(
  "- [ ] `why_it_matters` explains the cultural value of the knowledge.",
);

lines.push(
  "- [ ] The memory hook is accurate and genuinely useful.",
);

lines.push(
  "- [ ] Difficulty and importance are coherent.",
);

lines.push(
  "- [ ] Every factual claim needed for publication is supported by the listed source(s).",
);

lines.push(
  "- [ ] The source URL opens and supports the content.",
);

lines.push(
  "- [ ] QCM distractors are plausible without being misleading.",
);

lines.push(
  "- [ ] True/False wording is unambiguous.",
);

lines.push(
  "- [ ] Short-answer accepted answers are sufficient and safe.",
);

lines.push(
  "- [ ] Corrections actually teach something.",
);

lines.push(
  "- [ ] The interactions test the Knowledge Node rather than unrelated trivia.",
);

lines.push("");

lines.push(
  "---",
);

lines.push("");

// ------------------------------------------------------------
// Pending nodes by domain
// ------------------------------------------------------------

for (const domain of DOMAIN_ORDER) {
  const domainNodes =
    pending
      .filter(
        ({ content }) =>
          content.domain === domain,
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
    domainNodes.length === 0
  ) {
    continue;
  }

  lines.push(
    `## ${domain}`,
  );

  lines.push("");

  for (
    const {
      content,
      relativePath: nodePath,
    } of domainNodes
  ) {
    const sources =
      safeArray(
        content.sources,
      );

    const interactions =
      safeArray(
        content.interactions,
      );

    lines.push(
      `### ${statusIcon(
        content.editorial_review
          ?.status,
      )} ${escapeMarkdown(
        content.title,
      )}`,
    );

    lines.push("");

    lines.push(
      `- [ ] **Editorial review completed**`,
    );

    lines.push(
      `- File: \`${nodePath}\``,
    );

    lines.push(
      `- Slug: \`${escapeMarkdown(
        content.slug,
      )}\``,
    );

    lines.push(
      `- Theme: ${escapeMarkdown(
        content.theme,
      )}`,
    );

    lines.push(
      `- Chapter: ${escapeMarkdown(
        content.chapter,
      )}`,
    );

    lines.push(
      `- Knowledge type: \`${escapeMarkdown(
        content.knowledge_type,
      )}\``,
    );

    lines.push(
      `- Difficulty: **${
        content.difficulty ??
        "?"
      } / 5**`,
    );

    lines.push(
      `- Importance: **${
        content.importance ??
        "?"
      } / 5**`,
    );

    lines.push(
      `- Sources: **${sources.length}**`,
    );

    lines.push(
      `- Interactions: **${interactions.length}**`,
    );

    lines.push("");

    lines.push(
      "**Core idea**",
    );

    lines.push("");

    lines.push(
      escapeMarkdown(
        content.core_idea,
      ),
    );

    lines.push("");

    lines.push(
      "**Sources**",
    );

    lines.push("");

    if (
      sources.length === 0
    ) {
      lines.push(
        "- ⚠️ No source",
      );
    } else {
      for (
        const source of sources
      ) {
        lines.push(
          `- [ ] ${escapeMarkdown(
            source.publisher,
          )} — ${escapeMarkdown(
            source.title,
          )}`,
        );

        lines.push(
          `  - ${escapeMarkdown(
            source.url,
          )}`,
        );
      }
    }

    lines.push("");

    lines.push(
      "**Interactions**",
    );

    lines.push("");

    for (
      const interaction of
      interactions
    ) {
      lines.push(
        `- [ ] \`${escapeMarkdown(
          interaction.type,
        )}\` — ${escapeMarkdown(
          interaction.prompt,
        )}`,
      );
    }

    lines.push("");

    lines.push(
      "**Review decision**",
    );

    lines.push("");

    lines.push(
      "- [ ] Facts verified",
    );

    lines.push(
      "- [ ] Pedagogy validated",
    );

    lines.push(
      "- [ ] Interactions validated",
    );

    lines.push(
      "- [ ] Ready to switch `editorial_review.status` to `approved`",
    );

    lines.push("");

    lines.push(
      "---",
    );

    lines.push("");
  }
}

// ------------------------------------------------------------
// Approved nodes
// ------------------------------------------------------------

lines.push(
  "## Already approved",
);

lines.push("");

if (approved.length === 0) {
  lines.push(
    "_None._",
  );
} else {
  for (
    const {
      content,
      relativePath: nodePath,
    } of approved
  ) {
    lines.push(
      `- ✅ **${escapeMarkdown(
        content.title,
      )}** — \`${nodePath}\` — reviewed by ${escapeMarkdown(
        content.editorial_review
          ?.reviewed_by ??
          "unknown",
      )}`,
    );
  }
}

lines.push("");

// ------------------------------------------------------------
// Unknown status
// ------------------------------------------------------------

if (unknown.length > 0) {
  lines.push(
    "## ⚠️ Invalid or unknown editorial status",
  );

  lines.push("");

  for (
    const {
      content,
      relativePath: nodePath,
    } of unknown
  ) {
    lines.push(
      `- ${escapeMarkdown(
        content.title ??
          "Untitled",
      )} — \`${nodePath}\``,
    );
  }

  lines.push("");
}

// ------------------------------------------------------------
// Write report
// ------------------------------------------------------------

fs.mkdirSync(
  REPORT_DIRECTORY,
  {
    recursive: true,
  },
);

fs.writeFileSync(
  REPORT_PATH,
  `${lines.join("\n")}\n`,
  "utf8",
);

// ------------------------------------------------------------
// Console summary
// ------------------------------------------------------------

console.log("");
console.log(
  "============================================================",
);

console.log(
  "📝 CULTURE POINT G — EDITORIAL REVIEW REPORT",
);

console.log(
  "============================================================",
);

console.log("");

console.log(
  `Knowledge Nodes : ${nodes.length}`,
);

console.log(
  `Pending         : ${pending.length}`,
);

console.log(
  `Approved        : ${approved.length}`,
);

console.log(
  `Unknown status  : ${unknown.length}`,
);

console.log("");

console.log(
  "Pending by domain:",
);

for (const domain of DOMAIN_ORDER) {
  console.log(
    `  ${domain.padEnd(
      26,
      " ",
    )}${pendingByDomain.get(
      domain,
    ) ?? 0}`,
  );
}

console.log("");

console.log(
  `✅ Report generated: ${relativePath(
    REPORT_PATH,
  )}`,
);

console.log("");

if (unknown.length > 0) {
  console.error(
    "⚠️ Some files have an unknown editorial status.",
  );

  process.exit(1);
}