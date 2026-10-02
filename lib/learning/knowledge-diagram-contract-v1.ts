/** Optional public editorial labels. No private fields. */
export type KnowledgeDiagramV1Data = { type: "concept_map"; nodes: readonly string[] };
export function isKnowledgeDiagramV1(value: unknown): value is KnowledgeDiagramV1Data {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const diagram = value as Record<string, unknown>;
  return Object.keys(diagram).sort().join(",") === "nodes,type"
    && diagram.type === "concept_map"
    && Array.isArray(diagram.nodes) && diagram.nodes.length >= 1 && diagram.nodes.length <= 4
    && diagram.nodes.every(label => typeof label === "string" && label.trim().length > 0
      && label.length <= 40 && label.trim().split(/\s+/u).length <= 6 && !/[\r\n]/u.test(label));
}

// Compatibility for persisted offside cards created before diagram was added.
// Only public labels are shipped to the client, never the full editorial source.
const offsideLabels = ["Moment du ballon", "Position seule ≠ infraction", "Exceptions"];

function condenseDiagramLabel(point: string, index: number): string {
  const words = point.trim().replace(/\s+/gu, " ").split(" ");
  let label = "";
  for (const word of words.slice(0, 6)) {
    if ((label ? `${label} ${word}` : word).length > 38) break;
    label = label ? `${label} ${word}` : word;
  }
  if (!label) return words[0]?.slice(0, 37) ? `${words[0].slice(0, 37)}…` : `Idée clé ${index + 1}`;
  // Even a short teaching sentence stays complete only in Comprendre.
  if (label === words.join(" ")) label = words.length > 1 ? words.slice(0, -1).join(" ") : label.slice(0, -1);
  return label ? `${label}…` : `Idée clé ${index + 1}`;
}

export function knowledgeDiagramLabelsV1({ title, coreIdea, diagram, keyPoints = [] }: {
  title: string; coreIdea: string; diagram?: unknown; keyPoints?: readonly string[];
}): readonly string[] {
  if (isKnowledgeDiagramV1(diagram)) return diagram.nodes;
  const fallback = title === "Le principe du hors-jeu au football" ? offsideLabels
    : (keyPoints.length ? keyPoints : [coreIdea, title, "À retenir"])
      .slice(0, 4).map(condenseDiagramLabel);
  // A missing/invalid label must not hide the other valid public labels.
  const candidate = diagram && typeof diagram === "object" ? diagram as Record<string, unknown> : null;
  const nodes = candidate?.type === "concept_map" && Array.isArray(candidate.nodes) ? candidate.nodes : [];
  return fallback.map((label, index) => isKnowledgeDiagramV1({ type: "concept_map", nodes: [nodes[index]] })
    ? nodes[index] : label);
}
