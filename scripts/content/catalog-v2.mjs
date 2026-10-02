import { isKnowledgeDiagramV1 } from "../../lib/learning/knowledge-diagram-contract-v1.ts";
import fs from "node:fs";
import path from "node:path";

export const DOMAINS = ["Histoire", "Géographie", "Sciences", "Arts & Culture", "Économie", "Politique & Institutions", "Sport"];
export const normalizeText = value => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const text = value => typeof value === "string" && value.trim().length > 0;

export function loadContentCatalog(root = path.resolve("content/nodes")) {
  return fs.readdirSync(root, {recursive: true}).filter(file => file.endsWith(".json")).sort()
    .map(file => ({file: path.join(root, file), content: JSON.parse(fs.readFileSync(path.join(root, file), "utf8"))}));
}

export function validateV2Fields(node) {
  const errors = [];
  if (node.key_points !== undefined || node.editorial_review?.status === "approved") {
    if (!Array.isArray(node.key_points) || node.key_points.length < 3 || node.key_points.length > 4) errors.push("key_points must contain 3–4 points");
    if (Array.isArray(node.key_points)) {
      if (node.key_points.some(point => !text(point))) errors.push("key_points must be non-empty strings");
      const normalized = node.key_points.map(normalizeText);
      if (new Set(normalized).size !== normalized.length) errors.push("key_points contains normalized duplicates");
      if (normalized.includes(normalizeText(node.core_idea))) errors.push("key_points must not repeat core_idea verbatim");
    }
  }
  if (node.diagram !== undefined && !isKnowledgeDiagramV1(node.diagram)) errors.push("diagram must be exactly {type: concept_map, nodes: 1–4 non-empty labels of at most 40 characters and 6 words}");
  if (node.common_misconception !== undefined) {
    const m = node.common_misconception;
    if (!m || typeof m !== "object" || Array.isArray(m) || Object.keys(m).sort().join(",") !== "claim,correction"
      || !text(m.claim) || !text(m.correction)) errors.push("common_misconception must be exactly {claim, correction} with non-empty strings");
    else if (normalizeText(m.claim) === normalizeText(m.correction)
      || [m.claim, m.correction].some(value => normalizeText(value) === normalizeText(node.core_idea))) errors.push("common_misconception must distinguish claim, correction and core_idea");
  }
  if (node.connections !== undefined) {
    if (!Array.isArray(node.connections) || node.connections.length > 4 || node.connections.some(slug => !text(slug) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))) errors.push("connections must contain 0–4 kebab-case slugs");
    if (Array.isArray(node.connections)) {
      if (new Set(node.connections).size !== node.connections.length) errors.push("connections contains duplicates");
      if (node.connections.includes(node.slug)) errors.push("connections contains self connection");
    }
  }
  return errors;
}

// Cross-file invariants belong to the catalogue, never to a guessed single-file lookup.
export function catalogErrors(contents) {
  const issues = [];
  const slugs = new Set(contents.map(node => node.slug));
  const seen = new Set();
  const interactions = new Set();
  for (const node of contents) {
    if (seen.has(node.slug)) issues.push({slug: node.slug, message: "Duplicate node slug"});
    seen.add(node.slug);
    for (const target of Array.isArray(node.connections) ? node.connections : []) {
      if (!slugs.has(target)) issues.push({slug: node.slug, message: `Unknown connection: ${target}`});
    }
    for (const interaction of Array.isArray(node.interactions) ? node.interactions : []) {
      if (interactions.has(interaction.slug)) issues.push({slug: node.slug, message: `Duplicate catalogue interaction slug: ${interaction.slug}`});
      interactions.add(interaction.slug);
    }
  }
  return issues;
}

export function countBy(nodes, field) {
  const counts = {};
  for (const node of nodes) counts[node[field]] = (counts[node[field]] ?? 0) + 1;
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b, "en")));
}
