import type { BrainDomainPresentationV1 } from "@/lib/progression/brain-presentation-v1";
import { BrainVisualV2 } from "./brain-visual-v2";

/** Compatibility entry point; every Brain surface uses the canonical 3D renderer. */
export function BrainVisualV1(_props: { domains: readonly BrainDomainPresentationV1[] }) {
  void _props;
  return <BrainVisualV2 activeSlug={null} />;
}
