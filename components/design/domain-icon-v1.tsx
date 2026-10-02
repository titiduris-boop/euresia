import { ChartNoAxesColumnIncreasing, FlaskConical, Globe2, Landmark, Palette, ScrollText, Trophy, Circle } from "lucide-react";
import type { CSSProperties } from "react";

export const DOMAIN_ICONS_V1 = {
  history: ScrollText,
  geography: Globe2,
  science: FlaskConical,
  "arts-culture": Palette,
  economics: ChartNoAxesColumnIncreasing,
  "politics-institutions": Landmark,
  sport: Trophy,
} as const;

export function DomainIconV1({ slug }: { slug: string }) {
  const known = Object.hasOwn(DOMAIN_ICONS_V1, slug);
  const Icon = known ? DOMAIN_ICONS_V1[slug as keyof typeof DOMAIN_ICONS_V1] : Circle;
  return (
    <span aria-hidden="true" className="home-domain-icon inline-flex size-10 shrink-0 items-center justify-center rounded-control"
      style={{ "--domain-color": `var(--domain-${known ? slug : "neutral"})` } as CSSProperties}>
      <Icon aria-hidden="true" size={20} strokeWidth={1.8} />
    </span>
  );
}
