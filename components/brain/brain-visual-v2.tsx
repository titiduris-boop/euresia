import Image from "next/image";
import { brainAssetV1 } from "@/lib/brand/brain-assets-v1";

/** Assets are illustrations, never anatomical hit targets or intensity measurements. */
export function BrainVisualV2({ activeSlug, priority = false, sizes = "(min-width: 768px) 480px, (min-width: 488px) 440px, calc(100vw - 32px)" }: {
  activeSlug: string | null; priority?: boolean; sizes?: string;
}) {
  const src = brainAssetV1(activeSlug);
  return <div className="brain-visual-v2" aria-hidden="true">
    <Image src={src} alt="" width={1254} height={1254} sizes={sizes}
      priority={priority && activeSlug === null} className="brain-image-v2" />
  </div>;
}
