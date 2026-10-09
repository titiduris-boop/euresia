import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { loadContentCatalog, catalogErrors, validateV2Fields } from "./content/catalog-v2.mjs";

const ALLOWED_DOMAINS = new Set([
  "Histoire",
  "Géographie",
  "Sciences",
  "Arts & Culture",
  "Économie",
  "Politique & Institutions",
  "Sport",
]);

const ALLOWED_KNOWLEDGE_TYPES = new Set([
  "FACT",
  "ENTITY",
  "RELATION",
  "CONCEPT",
  "SEQUENCE",
]);

const ALLOWED_INTERACTION_TYPES = new Set([
  "QCM",
  "TRUE_FALSE",
  "SHORT_ANSWER",
]);

const ALLOWED_EDITORIAL_STATUSES = new Set([
  "pending",
  "approved",
]);

function isNonEmptyString(value) {
  return (
    typeof value === "string" &&
    value.trim().length > 0
  );
}

function isIntegerBetween(value, min, max) {
  return (
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  );
}

function isValidDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(
    `${value}T00:00:00Z`,
  );

  return !Number.isNaN(
    date.getTime(),
  );
}

function validateSlug(
  slug,
  field,
  errors,
) {
  if (!isNonEmptyString(slug)) {
    errors.push(
      `${field} must be a non-empty string`,
    );

    return;
  }

  if (
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(
      slug,
    )
  ) {
    errors.push(
      `${field} must use lowercase kebab-case`,
    );
  }
}

function validateEditorialReview(
  review,
  errors,
) {
  if (
    !review ||
    typeof review !== "object" ||
    Array.isArray(review)
  ) {
    errors.push(
      "editorial_review is required",
    );

    return;
  }

  if (
    !ALLOWED_EDITORIAL_STATUSES.has(
      review.status,
    )
  ) {
    errors.push(
      "editorial_review.status must be pending or approved",
    );

    return;
  }

  if (
    review.status === "pending"
  ) {
    if (
      review.reviewed_by !== null
    ) {
      errors.push(
        "editorial_review.reviewed_by must be null while status is pending",
      );
    }

    if (
      review.reviewed_at !== null
    ) {
      errors.push(
        "editorial_review.reviewed_at must be null while status is pending",
      );
    }

    return;
  }

  if (
    review.status === "approved"
  ) {
    if (
      !isNonEmptyString(
        review.reviewed_by,
      )
    ) {
      errors.push(
        "editorial_review.reviewed_by is required when status is approved",
      );
    }

    if (
      !isValidDate(
        review.reviewed_at,
      )
    ) {
      errors.push(
        "editorial_review.reviewed_at must use YYYY-MM-DD when status is approved",
      );
    }
  }
}

function validateSources(
  sources,
  errors,
) {
  if (
    !Array.isArray(sources) ||
    sources.length === 0
  ) {
    errors.push(
      "sources must contain at least one source",
    );

    return;
  }

  sources.forEach(
    (source, index) => {
      const prefix =
        `sources[${index}]`;

      if (
        !isNonEmptyString(
          source?.title,
        )
      ) {
        errors.push(
          `${prefix}.title is required`,
        );
      }

      if (
        !isNonEmptyString(
          source?.publisher,
        )
      ) {
        errors.push(
          `${prefix}.publisher is required`,
        );
      }

      if (
        !isNonEmptyString(
          source?.url,
        )
      ) {
        errors.push(
          `${prefix}.url is required`,
        );
      } else {
        try {
          const url =
            new URL(
              source.url,
            );

          if (
            url.protocol !== "https:" &&
            url.protocol !== "http:"
          ) {
            errors.push(
              `${prefix}.url must use HTTP or HTTPS`,
            );
          }
        } catch {
          errors.push(
            `${prefix}.url must be a valid URL`,
          );
        }
      }

      if (
        !isNonEmptyString(
          source?.accessed_at,
        )
      ) {
        errors.push(
          `${prefix}.accessed_at is required`,
        );
      } else if (
        !isValidDate(
          source.accessed_at,
        )
      ) {
        errors.push(
          `${prefix}.accessed_at must use YYYY-MM-DD`,
        );
      }
    },
  );
}

function validateQcm(
  interaction,
  prefix,
  errors,
) {
  if (
    !Array.isArray(
      interaction.options,
    ) ||
    interaction.options.length < 2
  ) {
    errors.push(
      `${prefix}.options must contain at least 2 options`,
    );

    return;
  }

  const ids =
    new Set();

  interaction.options.forEach(
    (option, index) => {
      if (
        !isNonEmptyString(
          option?.id,
        )
      ) {
        errors.push(
          `${prefix}.options[${index}].id is required`,
        );
      }

      if (
        !isNonEmptyString(
          option?.text,
        )
      ) {
        errors.push(
          `${prefix}.options[${index}].text is required`,
        );
      }

      if (
        ids.has(
          option?.id,
        )
      ) {
        errors.push(
          `${prefix}.options contains duplicate id "${option?.id}"`,
        );
      }

      ids.add(
        option?.id,
      );
    },
  );

  const correctOptionId =
    interaction.solution
      ?.correct_option_id;

  if (
    !isNonEmptyString(
      correctOptionId,
    )
  ) {
    errors.push(
      `${prefix}.solution.correct_option_id is required`,
    );

    return;
  }

  if (
    !ids.has(
      correctOptionId,
    )
  ) {
    errors.push(
      `${prefix}.solution.correct_option_id does not match any option`,
    );
  }
}

function validateTrueFalse(
  interaction,
  prefix,
  errors,
) {
  if (
    typeof interaction.solution
      ?.correct !== "boolean"
  ) {
    errors.push(
      `${prefix}.solution.correct must be true or false`,
    );
  }
}

function validateShortAnswer(
  interaction,
  prefix,
  errors,
) {
  const solution = interaction.solution;
  const kinds = ['term', 'name', 'acronym', 'identifier', 'formula', 'unit', 'number', 'date'];
  if (solution?.answer_kind !== undefined && !kinds.includes(solution.answer_kind)) {
    errors.push(`${prefix}.solution.answer_kind is invalid`);
  }
  if (solution?.typo_tolerant_answers !== undefined) {
    const eligible = solution.typo_tolerant_answers;
    if (!Array.isArray(eligible) || new Set(eligible).size !== eligible.length
      || eligible.some(answer => !isNonEmptyString(answer)
        || !Array.isArray(solution.accepted_answers) || !solution.accepted_answers.includes(answer))
      || (solution.answer_kind !== undefined && solution.answer_kind !== 'term')) {
      errors.push(`${prefix}.solution.typo_tolerant_answers must contain unique approved common-term answers only`);
    }
  }
  const answers =
    interaction.solution
      ?.accepted_answers;

  if (
    !Array.isArray(
      answers,
    ) ||
    answers.length === 0
  ) {
    errors.push(
      `${prefix}.solution.accepted_answers must contain at least one answer`,
    );

    return;
  }

  answers.forEach(
    (answer, index) => {
      if (
        !isNonEmptyString(
          answer,
        )
      ) {
        errors.push(
          `${prefix}.solution.accepted_answers[${index}] must be a non-empty string`,
        );
      }
    },
  );
}

function validateInteractions(
  interactions,
  errors,
) {
  if (
    !Array.isArray(
      interactions,
    ) ||
    interactions.length === 0
  ) {
    errors.push(
      "interactions must contain at least one interaction",
    );

    return;
  }

  const slugs =
    new Set();

  interactions.forEach(
    (
      interaction,
      index,
    ) => {
      const prefix =
        `interactions[${index}]`;

      validateSlug(
        interaction?.slug,
        `${prefix}.slug`,
        errors,
      );

      if (
        slugs.has(
          interaction?.slug,
        )
      ) {
        errors.push(
          `${prefix}.slug is duplicated`,
        );
      }

      slugs.add(
        interaction?.slug,
      );

      if (
        !ALLOWED_INTERACTION_TYPES.has(
          interaction?.type,
        )
      ) {
        errors.push(
          `${prefix}.type must be QCM, TRUE_FALSE or SHORT_ANSWER`,
        );
      }

      if (
        !isIntegerBetween(
          interaction?.difficulty,
          1,
          5,
        )
      ) {
        errors.push(
          `${prefix}.difficulty must be an integer from 1 to 5`,
        );
      }

      if (
        !isNonEmptyString(
          interaction?.prompt,
        )
      ) {
        errors.push(
          `${prefix}.prompt is required`,
        );
      }

      if (
        !isNonEmptyString(
          interaction?.correction,
        )
      ) {
        errors.push(
          `${prefix}.correction is required`,
        );
      } else if (
        interaction.correction
          .trim()
          .length < 40
      ) {
        errors.push(
          `${prefix}.correction is too short to be pedagogical`,
        );
      }

      if (
        interaction?.type ===
        "QCM"
      ) {
        validateQcm(
          interaction,
          prefix,
          errors,
        );
      }

      if (
        interaction?.type ===
        "TRUE_FALSE"
      ) {
        validateTrueFalse(
          interaction,
          prefix,
          errors,
        );
      }

      if (
        interaction?.type ===
        "SHORT_ANSWER"
      ) {
        validateShortAnswer(
          interaction,
          prefix,
          errors,
        );
      }
    },
  );
}

export function validateContent(
  content,
) {
  const errors = [];

  if (
    !["1.0", "2.0"].includes(content?.schema_version)
  ) {
    errors.push(
      'schema_version must be "1.0" or "2.0"',
    );
  }

  validateSlug(
    content?.slug,
    "slug",
    errors,
  );

  const requiredTextFields = [
    "title",
    "theme",
    "chapter",
    "core_idea",
    "explanation",
    "context",
    "why_it_matters",
  ];

  for (
    const field of
    requiredTextFields
  ) {
    if (
      !isNonEmptyString(
        content?.[field],
      )
    ) {
      errors.push(
        `${field} is required`,
      );
    }
  }

  if (
    !ALLOWED_DOMAINS.has(
      content?.domain,
    )
  ) {
    errors.push(
      `domain must be one of: ${[
        ...ALLOWED_DOMAINS,
      ].join(", ")}`,
    );
  }

  if (
    !ALLOWED_KNOWLEDGE_TYPES.has(
      content?.knowledge_type,
    )
  ) {
    errors.push(
      `knowledge_type must be one of: ${[
        ...ALLOWED_KNOWLEDGE_TYPES,
      ].join(", ")}`,
    );
  }

  if (
    !isIntegerBetween(
      content?.difficulty,
      1,
      5,
    )
  ) {
    errors.push(
      "difficulty must be an integer from 1 to 5",
    );
  }

  if (
    !isIntegerBetween(
      content?.importance,
      1,
      5,
    )
  ) {
    errors.push(
      "importance must be an integer from 1 to 5",
    );
  }

  if (
    isNonEmptyString(
      content?.core_idea,
    ) &&
    content.core_idea
      .trim()
      .length < 30
  ) {
    errors.push(
      "core_idea is too short to represent a useful Knowledge Node",
    );
  }

  if (
    isNonEmptyString(
      content?.explanation,
    ) &&
    content.explanation
      .trim()
      .length < 100
  ) {
    errors.push(
      "explanation is too short to be pedagogically useful",
    );
  }

  if (
    content?.memory_hook !==
      undefined &&
    content?.memory_hook !==
      null &&
    !isNonEmptyString(
      content.memory_hook,
    )
  ) {
    errors.push(
      "memory_hook must be a non-empty string when provided",
    );
  }

  validateEditorialReview(
    content?.editorial_review,
    errors,
  );

  validateSources(
    content?.sources,
    errors,
  );

  validateInteractions(
    content?.interactions,
    errors,
  );

  if (content?.schema_version === "2.0") errors.push(...validateV2Fields(content));
  return errors;
}

async function main() {
  const filePath =
    process.argv[2];

  if (!filePath) {
    console.error(
      "Usage: node scripts/validate-content.mjs <content-file.json>",
    );

    process.exit(1);
  }

  const absolutePath =
    path.resolve(
      process.cwd(),
      filePath,
    );

  if (
    !fs.existsSync(
      absolutePath,
    )
  ) {
    console.error(
      `❌ File not found: ${filePath}`,
    );

    process.exit(1);
  }

  let content;

  try {
    const raw =
      fs.readFileSync(
        absolutePath,
        "utf8",
      );

    content =
      JSON.parse(
        raw,
      );
  } catch (error) {
    console.error(
      "❌ Invalid JSON",
    );

    console.error(
      error instanceof Error
        ? error.message
        : error,
    );

    process.exit(1);
  }

  const catalogue = loadContentCatalog();
  // Replace the on-disk version for temporary approval files and standalone checks.
  const originalPath = absolutePath.replace(/\.review-tmp$/, "");
  const contents = catalogue.filter(({file}) => file !== originalPath).map(({content: node}) => node);
  contents.push(content);
  const { auditQuality } = await import('./content/quality-gates-v2.mjs');
  const errors = [...new Set([
    ...validateContent(content),
    ...catalogErrors(contents).filter(issue => issue.slug === content.slug).map(issue => issue.message),
    ...auditQuality(contents).issues.filter(issue => issue.slug === content.slug && issue.severity === 'ERROR').map(issue => `${issue.code}: ${issue.message}`),
  ])];

  if (
    errors.length > 0
  ) {
    console.error(
      `❌ Invalid content: ${filePath}`,
    );

    console.error("");

    errors.forEach(
      (
        error,
        index,
      ) => {
        console.error(
          `${index + 1}. ${error}`,
        );
      },
    );

    process.exit(1);
  }

  console.log(
    `✅ Content valid: ${filePath}`,
  );

  console.log(
    `   Knowledge: ${content.title}`,
  );

  console.log(
    `   Domain: ${content.domain}`,
  );

  console.log(
    `   Difficulty: ${content.difficulty}/5`,
  );

  console.log(
    `   Importance: ${content.importance}/5`,
  );

  console.log(
    `   Sources: ${content.sources.length}`,
  );

  console.log(
    `   Interactions: ${content.interactions.length}`,
  );

  console.log(
    `   Editorial review: ${content.editorial_review.status}`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
