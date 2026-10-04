import Image from "next/image";
import { cn } from "@/lib/utils";

export function EuresiaBrand({ variant = "compact", className, eager = false, sizes = "(min-width: 1024px) 180px, 160px" }: {
  variant?: "wordmark" | "emblem" | "compact"; className?: string; eager?: boolean; sizes?: string;
}) {
  if (variant === "wordmark") return <Image src="/brand/logo/euresia-logo.webp" alt="Eurésia"
    width={800} height={910} sizes={sizes} loading={eager ? "eager" : "lazy"} className={cn("h-auto w-40 object-contain", className)} />;
  return <span className={cn("inline-flex items-center gap-2", className)}>
    <Image src="/brand/logo/euresia-emblem.webp" alt={variant === "emblem" ? "Eurésia" : ""}
      width={512} height={512} sizes="48px" loading={eager ? "eager" : "lazy"} className="size-11 object-contain" />
    {variant === "compact" && <span className="text-lg font-extrabold tracking-tight">Eurésia</span>}
  </span>;
}
