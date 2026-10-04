"use client";
import Link from "next/link";
import { ProductIcon } from "@/components/brand/product-icon";
import { EuresiaBrand } from "@/components/brand/euresia-brand";
import { usePathname } from "next/navigation";

export const PRODUCT_DESTINATIONS_V1 = [
  { href: "/protected", label: "Accueil" },
  { href: "/protected/brain", label: "Mon cerveau" },
  { href: "/protected/knowledge", label: "Ma connaissance" },
  { href: "/protected/progression", label: "Progression" },
  { href: "/protected/league", label: "Ligue" },
] as const;

export const PRODUCT_NAVIGATION_ICONS_V1 = ["home", "brain", "explore", "progress", "trophy"] as const;

export function ProductNavigationV1() {
  const pathname = usePathname();
  return <ProductNavigationLinksV1 pathname={pathname} />;
}

export function ProductNavigationLinksV1({ pathname = "" }: { pathname?: string }) {
  return <nav aria-label="Navigation produit" className="product-navigation-v1 lg:h-auto fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-card-border bg-card px-2 h-[calc(64px+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] lg:static lg:mx-auto lg:flex lg:w-full lg:max-w-[1240px] lg:gap-1 lg:border-0 lg:bg-transparent lg:px-6 lg:pb-0 lg:pt-3">
    <Link href="/protected" aria-label="Eurésia — Accueil" className="hidden lg:mr-auto lg:flex"><EuresiaBrand /></Link>
    {PRODUCT_DESTINATIONS_V1.map(({ href, label }, index) => {
      const Icon = PRODUCT_NAVIGATION_ICONS_V1[index];
      const active = href === "/protected" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
      return <Link key={href} href={href} aria-current={active ? "page" : undefined}
        className={`flex h-16 min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-control text-[10px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring lg:h-11 lg:flex-row lg:gap-2 lg:px-3 lg:text-sm ${active ? "font-bold text-brand-link lg:underline lg:underline-offset-4" : "text-muted-foreground"}`}><ProductIcon name={Icon} className="size-8 lg:size-9" /><span>{label}</span></Link>;
    })}
  </nav>;
}
