import { getAdminActorV1 } from "@/lib/admin/admin-access-v1";
import { SidebarPlayerSummaryV1, SidebarPlayerSummarySkeletonV1 } from "@/components/navigation/sidebar-player-summary-v1";
import { AppUserMenu } from "@/components/app-user-menu";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Suspense } from "react";
import { ProductNavigationV1, ProductNavigationLinksV1 } from "@/components/product-navigation-v1";

async function AuthorizedUserMenu(){
  const isAdmin=Boolean(await getAdminActorV1());
  return <AppUserMenu isAdmin={isAdmin} />;
}

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const playerSummary = <Suspense fallback={<SidebarPlayerSummarySkeletonV1 />}><SidebarPlayerSummaryV1 /></Suspense>;
  return (
    <div className="app-shell-v3 relative min-h-screen lg:pl-[232px] pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-0">
      <Suspense fallback={<ProductNavigationLinksV1>{playerSummary}</ProductNavigationLinksV1>}><ProductNavigationV1>{playerSummary}</ProductNavigationV1></Suspense>
      <div className="app-user-controls absolute right-4 top-3 z-30 flex items-center gap-1 lg:right-6 lg:top-5">
        <ThemeSwitcher />
        <Suspense fallback={<AppUserMenu />}><AuthorizedUserMenu /></Suspense>
      </div>
      {children}
    </div>
  );
}
