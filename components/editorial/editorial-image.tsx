import Image from "next/image";

import { type AspectRatio, type Photo, unsplashSource } from "@/lib/images/photos";
import { cn } from "@/lib/utils";

const aspectClass: Record<AspectRatio, string> = {
  "4:5": "aspect-[4/5]",
  "3:2": "aspect-[3/2]",
  "1:1": "aspect-square",
};

interface EditorialImageProps {
  photo: Photo;
  ratio: AspectRatio;
  sizes: string;
  priority?: boolean;
  className?: string;
  imageClassName?: string;
}

/** An editorial photo in a fixed frame, cropped on the CDN to the frame's ratio. */
export function EditorialImage({
  photo,
  ratio,
  sizes,
  priority,
  className,
  imageClassName,
}: EditorialImageProps) {
  return (
    <div
      className={cn("relative overflow-hidden rounded-xs bg-surface-muted", aspectClass[ratio], className)}
    >
      <Image
        src={unsplashSource(photo.id, ratio).url}
        alt={photo.alt}
        fill
        sizes={sizes}
        quality={70}
        preload={priority}
        placeholder="blur"
        blurDataURL={photo.blurDataUrl}
        className={cn("object-cover", imageClassName)}
      />
    </div>
  );
}
