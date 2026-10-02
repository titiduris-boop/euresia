"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const PRODUCT_DESTINATIONS_V1 = [
  { href: "/protected", label: "Accueil" },
  { href: "/protected/brain", label: "Brain" },
  { href: "/protected/knowledge", label: "Knowledge" },
  { href: "/protected/progression", label: "Progression" },
  { href: "/protected/league", label: "League" },
] as const;

export function ProductNavigationV1() {
  const pathname = usePathname();
  return <ProductNavigationLinksV1 pathname={pathname} />;
}

export function ProductNavigationLinksV1({ pathname = "" }: { pathname?: string }) {
  return <nav aria-label="Navigation produit" className="mx-auto flex w-full max-w-4xl flex-wrap gap-2 px-5 pt-5">
    {PRODUCT_DESTINATIONS_V1.map(({ href, label }) => {
      const active = href === "/protected" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
      return <Link key={href} href={href} aria-current={active ? "page" : undefined}
        className={`inline-flex min-h-11 items-center rounded-md border px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${active ? "font-bold underline underline-offset-4" : "text-muted-foreground"}`}>{label}</Link>;
    })}
  </nav>;
}
