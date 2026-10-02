import { DomainIconV1 } from "./domain-icon-v1";

// Presentation fallback for entry screens whose existing payload has names only.
const DOMAIN_NAMES_V1: Record<string, string> = {
  Histoire: "history",
  Géographie: "geography",
  Sciences: "science",
  "Arts & Culture": "arts-culture",
  Économie: "economics",
  "Politique & Institutions": "politics-institutions",
  Sport: "sport",
};
export function domainSlugFromNameV1(name: string) {
  return Object.hasOwn(DOMAIN_NAMES_V1, name) ? DOMAIN_NAMES_V1[name] : "neutral";
}
export function DomainNameIconV1({ name }: { name: string }) {
  return <DomainIconV1 slug={domainSlugFromNameV1(name)} />;
}
