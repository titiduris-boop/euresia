import fs from "node:fs";
import path from "node:path";

export const FACTORY_ROLES = ["discovery", "comprehension", "reactivation", "challenge"];

export function loadApprovedContent(root = path.resolve("content/nodes")) {
  return fs.readdirSync(root, {recursive: true}).filter((file) => file.endsWith(".json")).sort()
    .map((file) => ({file: path.join(root, file), content: JSON.parse(fs.readFileSync(path.join(root, file), "utf8"))}))
    .filter(({content}) => content.editorial_review?.status === "approved");
}

export function editorialErrors(content) {
  const errors = [];
  for (const field of ["slug", "title", "core_idea"]) {
    if (typeof content[field] !== "string" || !content[field].trim()) errors.push(`Missing ${field}`);
  }
  if (content.editorial_review?.status !== "approved") errors.push("Editorial review is not approved");
  const slugs = content.interactions?.map((i) => i.slug) ?? [];
  if (slugs.length !== 3 || slugs.some((s) => typeof s !== "string" || !s.trim()) || new Set(slugs).size !== 3) {
    errors.push("Expected exactly 3 distinct editorial interactions");
  }
  return errors;
}

export function buildFactorySteps(content, interactions) {
  return FACTORY_ROLES.map((role, index) => ({position: index + 1, role,
    interaction_id: index === 0 ? null : interactions[index - 1].id,
    public_payload: index === 0 ? buildLearningCardPayloadV1(content) : {},
  }));
}

// Explicit public allowlist: never copy interactions, solutions or review metadata.
export function buildLearningCardPayloadV1(content) {
  return {
    kind: "learning_card_v1",
    title: content.title,
    coreIdea: content.core_idea,
    explanation: content.explanation,
    context: content.context,
    whyItMatters: content.why_it_matters,
    // Existing trainable-knowledge SQL checks this legacy alias.
    body: content.core_idea,
    ...(typeof content.memory_hook === "string" && content.memory_hook.trim()
      ? {memoryHook: content.memory_hook} : {}),
  };
}

function discoveryPayloadMatches(content, payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  // Persisted V1 discoveries remain valid until an explicitly authorized sync.
  if (payload.kind === undefined) {
    return payload.body === content.core_idea
      && Object.keys(payload).every((key) => ["body", "title", "eyebrow"].includes(key));
  }
  const expected = buildLearningCardPayloadV1(content);
  return Object.keys(payload).length === Object.keys(expected).length
    && Object.entries(expected).every(([key, value]) =>
      typeof value === "string" && value.trim().length > 0 && payload[key] === value);
}

// One strict contract shared by the Factory and coverage audit. No state/rating writes.
export function factoryMissionErrors(content, node, mission, steps, interactions) {
  const errors = [...editorialErrors(content)];
  if (!node || node.slug !== content.slug || node.validation_status !== "validated") errors.push("Canonical validated DB Node missing");
  if (!mission || mission.slug !== content.slug || mission.chapter_id !== node?.chapter_id || mission.validation_status !== "validated") {
    errors.push("Canonical validated Mission missing");
  }
  if (steps.length !== 4) errors.push("Expected exactly 4 Mission steps");
  const ordered = [...steps].sort((a, b) => a.position - b.position);
  const seen = new Set();
  for (const [index, role] of FACTORY_ROLES.entries()) {
    const step = ordered[index];
    if (!step || step.position !== index + 1 || step.role !== role) {
      errors.push(`Expected ${role} at position ${index + 1}`); continue;
    }
    if (index === 0) {
      if (step.interaction_id !== null || !discoveryPayloadMatches(content, step.public_payload)) errors.push("Invalid discovery payload/link");
      continue;
    }
    const interaction = interactions.find((i) => i.id === step.interaction_id);
    if (!interaction || interaction.validation_status !== "validated"
      || interaction.knowledge_node_id !== node?.id || interaction.slug !== content.interactions?.[index - 1]?.slug) {
      errors.push(`Invalid ${role} interaction: expected validated editorial interaction of the same Node`);
    }
    if (seen.has(step.interaction_id)) errors.push("Repeated interaction");
    seen.add(step.interaction_id);
  }
  return errors;
}

export function catalogFromContent(approved) {
  return approved.map(({content}) => ({slug: content.slug, core_idea: content.core_idea,
    interaction_slugs: content.interactions.map((i) => i.slug)})).sort((a, b) => a.slug.localeCompare(b.slug, "en"));
}

export function auditCoverage(approved, db) {
  const failures = [];
  const slugs = new Set();
  for (const {content} of approved) {
    const nodes = db.knowledge_nodes.filter((n) => n.slug === content.slug);
    const missions = db.missions.filter((m) => m.slug === content.slug);
    const mission = missions[0];
    const errors = factoryMissionErrors(content, nodes[0], mission,
      db.mission_steps.filter((s) => mission && s.mission_id === mission.id), db.interactions);
    if (nodes.length !== 1) errors.push(`Expected one DB Node, found ${nodes.length}`);
    if (missions.length !== 1) errors.push(`Expected one canonical Mission, found ${missions.length}`);
    if (slugs.has(content.slug)) errors.push("Duplicate approved slug");
    slugs.add(content.slug);
    if (errors.length) failures.push({slug: content.slug, errors});
  }
  if (!approved.length) failures.push({slug: "catalog", errors: ["No approved content"]});
  return failures;
}
