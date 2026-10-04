import Image from "next/image";
import { cn } from "@/lib/utils";

export function EuresiaBrand({ variant = "compact", className }: {
  variant?: "wordmark" | "emblem" | "compact"; className?: string;
}) {
  if (variant === "wordmark") return <Image src="/brand/logo/euresia-logo.webp" alt="Eurésia"
    width={800} height={910} sizes="160px" className={cn("h-auto w-32 object-contain", className)} />;
  return <span className={cn("inline-flex items-center gap-2", className)}>
    <Image src="/brand/logo/euresia-emblem.webp" alt={variant === "emblem" ? "Eurésia" : ""}
      width={512} height={512} sizes="48px" className="size-11 object-contain" />
    {variant === "compact" && <span className="text-lg font-extrabold tracking-tight">Eurésia</span>}
  </span>;
}
