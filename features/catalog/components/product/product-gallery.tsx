"use client";

import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import Image from "next/image";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useRef, useState } from "react";

import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";

import type { CatalogImage } from "../../types";
import { ProductImage } from "../product-image";

// Shared by the mobile carousel and the desktop main image, so the first photo resolves to one file and downloads once.
const mainSizes = "(min-width: 1440px) 680px, (min-width: 1024px) 50vw, 100vw";

const iconButton =
  "inline-flex size-touch items-center justify-center rounded-full bg-surface text-ink press hover:bg-surface-muted focus-visible:focus-ring";

export function ProductGallery({ images, productName }: { images: CatalogImage[]; productName: string }) {
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);
  const current = images[index] ?? images[0];
  if (!current) return null;

  const go = (next: number) => setIndex((next + images.length) % images.length);
  const label = (at: number) => `Photo ${at + 1} of ${images.length}`;

  return (
    <div className="flex flex-col gap-3 lg:flex-row-reverse lg:gap-4">
      {/* Mobile: swipe between photos with native scroll snapping. */}
      <div className="relative lg:hidden">
        <div
          ref={stripRef}
          className="-mx-gutter flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain"
          onScroll={(event) => {
            const strip = event.currentTarget;
            setIndex(Math.round(strip.scrollLeft / strip.clientWidth));
          }}
          aria-roledescription="carousel"
          aria-label={`${productName} photos`}
        >
          {images.map((image, at) => (
            <button
              key={image.id}
              type="button"
              aria-roledescription="slide"
              aria-label={`${label(at)}: ${image.alt}. Open full screen`}
              onClick={() => {
                setIndex(at);
                setZoomed(true);
              }}
              className="relative aspect-[4/5] w-full shrink-0 snap-center bg-surface-muted"
            >
              <ProductImage image={image} sizes={mainSizes} priority={at === 0} alt="" />
            </button>
          ))}
        </div>
        {images.length > 1 ? (
          <p className="mt-3 flex justify-center gap-2" aria-hidden="true">
            {images.map((image, at) => (
              <span
                key={image.id}
                className={cn(
                  "size-2 rounded-full transition-colors duration-[var(--dur-fast)]",
                  at === index ? "bg-ink" : "bg-border-strong",
                )}
              />
            ))}
          </p>
        ) : null}
      </div>

      {/* Desktop: large photo with thumbnails beside it. */}
      <div className="relative hidden flex-1 lg:block">
        <button
          type="button"
          onClick={() => setZoomed(true)}
          className="group relative block aspect-[4/5] w-full cursor-zoom-in overflow-hidden rounded-xs bg-surface-muted focus-visible:focus-ring"
          aria-label={`${label(index)}: ${current.alt}. Open full screen`}
        >
          {!zoomed ? (
            <m.div
              layoutId={`photo-${current.id}`}
              transition={transitions.move}
              className="absolute inset-0"
            >
              <ProductImage image={current} sizes={mainSizes} priority alt="" />
            </m.div>
          ) : null}
          <span className={cn(iconButton, "absolute right-4 bottom-4 opacity-0 group-hover:opacity-100")}>
            <ZoomIn aria-hidden="true" size={20} strokeWidth={1.5} />
          </span>
        </button>
      </div>
      {images.length > 1 ? (
        <ul className="hidden w-[88px] shrink-0 flex-col gap-3 lg:flex" aria-label="Choose a photo">
          {images.map((image, at) => (
            <li key={image.id}>
              <button
                type="button"
                onClick={() => setIndex(at)}
                aria-label={label(at)}
                aria-current={at === index ? "true" : undefined}
                className={cn(
                  "relative block aspect-[4/5] w-full press overflow-hidden rounded-xs bg-surface-muted focus-visible:focus-ring",
                  "after:absolute after:inset-0 after:rounded-xs after:border-2 after:transition-colors after:duration-[var(--dur-fast)]",
                  at === index
                    ? "after:border-ink"
                    : "after:border-transparent hover:after:border-border-strong",
                )}
              >
                <ProductImage image={image} sizes="88px" alt="" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <DialogPrimitive.Root
        open={zoomed}
        onOpenChange={(open) => {
          setZoomed(open);
          // Leave the mobile strip on the photo that was last shown full screen.
          const strip = stripRef.current;
          if (!open && strip) strip.scrollTo({ left: index * strip.clientWidth });
        }}
      >
        <AnimatePresence>
          {zoomed ? (
            <DialogPrimitive.Portal forceMount>
              <DialogPrimitive.Overlay asChild forceMount>
                <m.div
                  className="fixed inset-0 z-50 bg-bg"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={transitions.base}
                />
              </DialogPrimitive.Overlay>
              <DialogPrimitive.Content
                forceMount
                className="fixed inset-0 z-50 flex flex-col outline-none"
                onKeyDown={(event) => {
                  if (event.key === "ArrowRight") go(index + 1);
                  if (event.key === "ArrowLeft") go(index - 1);
                }}
              >
                <div className="flex items-center justify-between px-gutter py-3">
                  <DialogPrimitive.Title className="text-sm text-ink-muted">
                    {productName}, {label(index).toLowerCase()}
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="sr-only">
                    Use the arrow keys to move between photos. Press Escape to close.
                  </DialogPrimitive.Description>
                  <DialogPrimitive.Close className={iconButton} aria-label="Close full screen">
                    <X aria-hidden="true" size={20} strokeWidth={1.5} />
                  </DialogPrimitive.Close>
                </div>
                <div className="relative flex-1">
                  <m.div
                    layoutId={`photo-${current.id}`}
                    transition={transitions.move}
                    className="absolute inset-0"
                  >
                    <Image
                      src={current.url}
                      alt={current.alt}
                      fill
                      sizes="100vw"
                      quality={85}
                      placeholder={current.blurDataUrl ? "blur" : "empty"}
                      blurDataURL={current.blurDataUrl ?? undefined}
                      className="object-contain"
                    />
                  </m.div>
                </div>
                {images.length > 1 ? (
                  <div className="flex items-center justify-center gap-4 py-4">
                    <button
                      type="button"
                      className={iconButton}
                      onClick={() => go(index - 1)}
                      aria-label="Previous photo"
                    >
                      <ChevronLeft aria-hidden="true" size={20} strokeWidth={1.5} />
                    </button>
                    <p className="text-sm text-ink-muted tabular" aria-live="polite">
                      {index + 1} / {images.length}
                    </p>
                    <button
                      type="button"
                      className={iconButton}
                      onClick={() => go(index + 1)}
                      aria-label="Next photo"
                    >
                      <ChevronRight aria-hidden="true" size={20} strokeWidth={1.5} />
                    </button>
                  </div>
                ) : null}
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          ) : null}
        </AnimatePresence>
      </DialogPrimitive.Root>
    </div>
  );
}
