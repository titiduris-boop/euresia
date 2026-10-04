import { EuresiaBrand } from "@/components/brand/euresia-brand";
import Link from "next/link";
import { ThemeSwitcher } from "@/components/theme-switcher";
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <main className="flex min-h-svh flex-col items-center justify-center gap-5 px-5 py-8"><Link href="/" className="progression-link font-bold"><EuresiaBrand variant="wordmark" /></Link><div className="w-full max-w-sm">{children}</div><ThemeSwitcher /></main>;
}
