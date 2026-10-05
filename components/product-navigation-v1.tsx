"use client";
import Link from "next/link";
import { ProductIcon } from "@/components/brand/product-icon";
import { EuresiaBrand } from "@/components/brand/euresia-brand";
import { usePathname } from "next/navigation";

export const PRODUCT_DESTINATIONS_V1 = [
  { href: "/protected", label: "Accueil" },
  { href: "/protected/brain", label: "Mon cerveau" },
  { href: "/protected/knowledge", label: "Mes connaissances" },
  { href: "/protected/progression", label: "Progression" },
  { href: "/protected/league", label: "Ligue" },
] as const;

export const PRODUCT_NAVIGATION_ICONS_V1 = ["home", "brain", "explore", "progress", "trophy"] as const;

type NavigationMode = "full" | "desktop-only";

export function ProductNavigationV1({ children, mode = "full" }: { children?: React.ReactNode; mode?: NavigationMode }) {
  const pathname = usePathname();
  return <ProductNavigationLinksV1 pathname={pathname} mode={mode}>{children}</ProductNavigationLinksV1>;
}

export function ProductNavigationLinksV1({ pathname = "", children, mode = "full" }: { pathname?: string; children?: React.ReactNode; mode?: NavigationMode }) {
  return <nav aria-label="Navigation produit" data-mode={mode} className={`product-navigation-v1 ${mode === "desktop-only" ? "hidden" : "grid"} fixed inset-x-0 bottom-0 z-50 grid-cols-5 border-t border-card-border bg-card px-2 h-[calc(64px+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:flex lg:w-[232px] lg:flex-col lg:gap-2 lg:border-t-0 lg:border-r lg:px-3 lg:pb-4 lg:pt-5 lg:h-screen`}>
    <Link href="/protected" aria-label="Eurésia — Accueil" className="navigation-brand hidden lg:mb-4 lg:flex lg:justify-center"><EuresiaBrand variant="wordmark" eager sizes="(min-width: 1024px) 180px, 1px" className="w-[180px]" /></Link>
    {PRODUCT_DESTINATIONS_V1.map(({ href, label }, index) => {
      const Icon = PRODUCT_NAVIGATION_ICONS_V1[index];
      const active = href === "/protected" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
      return <Link key={href} href={href} aria-current={active ? "page" : undefined}
        className={`product-navigation-item flex h-16 min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-control text-[10px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring lg:h-11 lg:flex-row lg:gap-3 lg:justify-start lg:px-3 lg:text-sm ${active ? "font-bold text-brand-link" : "text-muted-foreground"}`}><ProductIcon name={Icon} className="size-8 lg:size-9" /><span>{label}</span></Link>;
    })}
    <div className="sidebar-player-slot hidden lg:mt-auto lg:block lg:pt-4 lg:pb-[env(safe-area-inset-bottom)]">{children}</div>
  </nav>;
}
