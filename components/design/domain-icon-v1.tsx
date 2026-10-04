import Image from "next/image";
import type { CSSProperties } from "react";

export const DOMAIN_ICONS_V1 = {
  history: "/brand/pictos/history.webp",
  geography: "/brand/pictos/geography.webp",
  science: "/brand/pictos/science.webp",
  "arts-culture": "/brand/pictos/arts-culture.webp",
  economics: "/brand/pictos/economy.webp",
  "politics-institutions": "/brand/pictos/politics-institutions.webp",
  sport: "/brand/pictos/sport.webp",
} as const;

export function DomainIconV1({ slug }: { slug: string }) {
  const known = Object.hasOwn(DOMAIN_ICONS_V1, slug);
  const src = known ? DOMAIN_ICONS_V1[slug as keyof typeof DOMAIN_ICONS_V1] : "/brand/pictos/explore.webp";
  return <span aria-hidden="true" className="home-domain-icon inline-flex size-10 shrink-0 items-center justify-center rounded-control"
    style={{ "--domain-color": `var(--domain-${known ? slug : "neutral"})` } as CSSProperties}>
    <Image src={src} alt="" width={64} height={64} sizes="48px" className="size-full object-contain" />
  </span>;
}
