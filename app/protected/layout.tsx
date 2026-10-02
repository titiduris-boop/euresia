import { LogoutButton } from "@/components/logout-button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Suspense } from "react";
import { ProductNavigationV1, ProductNavigationLinksV1 } from "@/components/product-navigation-v1";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <Suspense fallback={<ProductNavigationLinksV1 />}><ProductNavigationV1 /></Suspense>
      {children}
      <footer className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-5 pb-8">
        <LogoutButton variant="ghost" />
        <ThemeSwitcher />
      </footer>
    </div>
  );
}
