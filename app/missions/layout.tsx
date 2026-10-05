import { ProductNavigationV1, ProductNavigationLinksV1 } from "@/components/product-navigation-v1";
import { SidebarPlayerSummaryV1, SidebarPlayerSummarySkeletonV1 } from "@/components/navigation/sidebar-player-summary-v1";
import { Suspense } from "react";
import { requireEntryStageV1 } from "@/lib/auth/player-entry-v1";
async function Guard({ children }: { children: React.ReactNode }) { await requireEntryStageV1("complete"); return children; }
export default function Layout({ children }: { children: React.ReactNode }) {
  const playerSummary = <Suspense fallback={<SidebarPlayerSummarySkeletonV1 />}><SidebarPlayerSummaryV1 /></Suspense>;
  return <Suspense fallback={<p role="status">Chargement…</p>}><Guard>
    <div className="mission-shell min-h-screen lg:pl-[232px]">
      <Suspense fallback={<ProductNavigationLinksV1 mode="desktop-only">{playerSummary}</ProductNavigationLinksV1>}>
        <ProductNavigationV1 mode="desktop-only">{playerSummary}</ProductNavigationV1>
      </Suspense>
      {children}
    </div>
  </Guard></Suspense>;
}
