import { APP_NAME } from "@/lib/config/app-config";
import Link from "next/link";
import { ThemeSwitcher } from "@/components/theme-switcher";
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <main className="flex min-h-svh flex-col items-center justify-center gap-5 px-5 py-8"><Link href="/" className="progression-link font-bold">{APP_NAME}</Link><div className="w-full max-w-sm">{children}</div><ThemeSwitcher /></main>;
}
