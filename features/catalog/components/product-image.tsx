import Image from "next/image";

import { cn } from "@/lib/utils";

import type { CatalogImage } from "../types";

type ImageLike = Pick<CatalogImage, "url" | "alt" | "blurDataUrl">;

interface ProductImageProps {
  image: ImageLike;
  /** Responsive sizes hint, e.g. "(min-width: 1024px) 25vw, 50vw". Required so the browser fetches the right width. */
  sizes: string;
  priority?: boolean;
  className?: string;
  /** Overrides the alt text, e.g. "" when the image repeats a visible product name. */
  alt?: string;
}

/**
 * Product photo in the 4:5 frame used across the store. Fills its parent,
 * which sets the aspect ratio, and shows the blurred thumbnail while loading.
 */
export function ProductImage({ image, sizes, priority, className, alt }: ProductImageProps) {
  return (
    <Image
      src={image.url}
      alt={alt ?? image.alt}
      fill
      sizes={sizes}
      quality={70}
      preload={priority}
      placeholder={image.blurDataUrl ? "blur" : "empty"}
      blurDataURL={image.blurDataUrl ?? undefined}
      className={cn("object-cover", className)}
    />
  );
}
