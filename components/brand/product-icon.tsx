import Image from "next/image";
import { cn } from "@/lib/utils";

export const PRODUCT_ICON_ASSETS = {
  home: "/brand/pictos/home.webp", explore: "/brand/pictos/explore.webp",
  mission: "/brand/pictos/mission.webp", brain: "/brand/pictos/brain.webp",
  progress: "/brand/pictos/progress.webp", profile: "/brand/pictos/profile.webp",
  trophy: "/brand/pictos/trophy.webp", streak: "/brand/pictos/streak.webp",
  settings: "/brand/pictos/settings.webp",
  friends: "/brand/icons/friends.webp", duels: "/brand/icons/duels.webp",
} as const;
export function ProductIcon({ name, className, sizes = "48px" }: { name: keyof typeof PRODUCT_ICON_ASSETS; className?: string; sizes?: string }) {
  return <Image aria-hidden="true" src={PRODUCT_ICON_ASSETS[name]} alt="" width={64} height={64}
    sizes={sizes} className={cn("inline-block size-10 shrink-0 object-contain", className)} />;
}
