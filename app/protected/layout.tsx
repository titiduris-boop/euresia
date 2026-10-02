import { LogoutButton } from "@/components/logout-button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Suspense } from "react";
import { ProductNavigationV1, ProductNavigationLinksV1 } from "@/components/product-navigation-v1";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-0">
      <Suspense fallback={<ProductNavigationLinksV1 />}><ProductNavigationV1 /></Suspense>
      {children}
      <footer className="mx-auto flex w-full max-w-[1240px] items-center justify-between gap-4 px-4 pb-5 lg:px-6">
        <LogoutButton variant="ghost" />
        <ThemeSwitcher />
      </footer>
    </div>
  );
}
