import { LogoutButton } from "@/components/logout-button";
import { ThemeSwitcher } from "@/components/theme-switcher";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      {children}
      <footer className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-5 pb-8">
        <LogoutButton variant="ghost" />
        <ThemeSwitcher />
      </footer>
    </div>
  );
}
