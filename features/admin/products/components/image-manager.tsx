"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  type UniqueIdentifier,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, ImagePlus, Star, Trash2 } from "lucide-react";
import Image from "next/image";
import { type DragEvent, type ReactNode, useId, useRef, useState } from "react";
import { useFieldArray, useFormContext } from "react-hook-form";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { usePrefersReducedMotion } from "@/lib/hooks/use-media-query";
import { cn } from "@/lib/utils";
import type { ProductFormValues } from "@/lib/validations/product";

import { ACCEPTED_IMAGE_TYPES, dimensionProblem, fileProblem, type UploadedImage } from "../upload-rules";
import { useProductControlId } from "./form-ids";

const MAX_IMAGES = 12;

async function readDimensions(file: File): Promise<{ width: number; height: number } | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    // The browser can't decode it; the server will say so.
    return null;
  }
}

async function upload(file: File): Promise<UploadedImage | { error: string }> {
  const body = new FormData();
  body.append("file", file);
  try {
    const response = await fetch("/admin/products/upload", { method: "POST", body });
    const json: unknown = await response.json();
    if (response.ok) return json as UploadedImage;
    const error = (json as { error?: unknown }).error;
    return { error: typeof error === "string" ? error : `${file.name} couldn’t be uploaded.` };
  } catch {
    return { error: `${file.name} couldn’t be uploaded. Check your connection and try again.` };
  }
}

/** Product photos: drop or choose files, drag (or use the keyboard) to reorder, alt text on each. */
export function ImageManager() {
  const controlId = useProductControlId();
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<ProductFormValues>();
  const { fields, append, remove, move } = useFieldArray({ control, name: "images" });
  const [uploading, setUploading] = useState<string[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const instructionsId = useId();
  // dnd-kit numbers its screen-reader ids from a module counter; a stable id keeps SSR and hydration in step.
  const dndId = useId();
  const reducedMotion = usePrefersReducedMotion();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const position = (id: UniqueIdentifier) => fields.findIndex((field) => field.id === id) + 1;

  async function addFiles(files: File[]) {
    setProblems([]);
    const room = MAX_IMAGES - fields.length - uploading.length;
    const found: string[] = [];
    if (files.length > room) {
      found.push(`A product can have ${MAX_IMAGES} images. Only the first ${Math.max(room, 0)} were added.`);
    }
    const accepted: File[] = [];
    for (const file of files.slice(0, Math.max(room, 0))) {
      const problem = fileProblem(file);
      if (problem) {
        found.push(problem);
        continue;
      }
      const size = await readDimensions(file);
      const tooSmall = size ? dimensionProblem(file.name, size.width, size.height) : null;
      if (tooSmall) {
        found.push(tooSmall);
        continue;
      }
      accepted.push(file);
    }
    setProblems(found);
    if (accepted.length === 0) return;

    setUploading((current) => [...current, ...accepted.map((file) => file.name)]);
    // One at a time keeps the order the files were chosen in.
    for (const file of accepted) {
      const result = await upload(file);
      setUploading((current) => {
        const index = current.indexOf(file.name);
        return index === -1 ? current : [...current.slice(0, index), ...current.slice(index + 1)];
      });
      if ("error" in result) {
        setProblems((current) => [...current, result.error]);
        continue;
      }
      append({ ...result, alt: "" }, { shouldFocus: false });
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void addFiles([...event.dataTransfer.files]);
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    move(position(active.id) - 1, position(over.id) - 1);
  }

  const listError = errors.images?.message ?? errors.images?.root?.message;

  return (
    <div className="flex flex-col gap-4">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "flex flex-col items-center gap-3 rounded-md border border-dashed border-border-strong p-8 text-center",
          dragging && "border-ink bg-surface-muted",
        )}
      >
        <ImagePlus aria-hidden="true" size={24} strokeWidth={1.5} className="text-ink-muted" />
        <p className="text-sm">Drop images here, or</p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          id={controlId("images")}
          onClick={() => inputRef.current?.click()}
          disabled={fields.length + uploading.length >= MAX_IMAGES}
        >
          Choose images
        </Button>
        <p className="text-xs text-ink-muted">
          JPEG, PNG or WebP, up to 4 MB, at least 800 × 800px. The first image is the cover.
        </p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          multiple
          hidden
          onChange={(event) => {
            void addFiles([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />
      </div>

      <div aria-live="polite" className="flex flex-col gap-1 text-sm">
        {uploading.length > 0 ? (
          <p className="flex items-center gap-2 text-ink-muted">
            <Spinner size={16} />
            Uploading {uploading.length === 1 ? uploading[0] : `${uploading.length} images`}…
          </p>
        ) : null}
        {problems.map((problem) => (
          <p key={problem} className="text-danger">
            {problem}
          </p>
        ))}
        {listError ? <p className="text-danger">{listError}</p> : null}
      </div>

      {fields.length > 0 ? (
        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
          accessibility={{
            screenReaderInstructions: {
              draggable:
                "To reorder, press Space or Enter to pick up the image, use the arrow keys to move it, then press Space or Enter to drop it. Press Escape to cancel.",
            },
            announcements: {
              onDragStart: ({ active }) => `Picked up image ${position(active.id)}.`,
              onDragOver: ({ active, over }) =>
                over ? `Image ${position(active.id)} is over position ${position(over.id)}.` : undefined,
              onDragEnd: ({ active, over }) =>
                over
                  ? `Image dropped at position ${position(over.id)}.`
                  : `Image ${position(active.id)} dropped.`,
              onDragCancel: ({ active }) =>
                `Reordering cancelled. Image ${position(active.id)} stayed in place.`,
            },
          }}
        >
          <SortableContext items={fields.map((field) => field.id)} strategy={rectSortingStrategy}>
            <p id={instructionsId} className="sr-only">
              Drag the handle on an image to change the order. The first image is the cover.
            </p>
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {fields.map((field, index) => (
                <SortableImage key={field.id} id={field.id} reducedMotion={reducedMotion}>
                  {(handle) => (
                    <>
                      <div className="relative aspect-square overflow-hidden rounded-xs bg-surface-muted">
                        <Image
                          src={field.url}
                          alt=""
                          fill
                          sizes="(min-width: 1280px) 240px, (min-width: 640px) 45vw, 90vw"
                          className="object-cover"
                          placeholder={field.blurDataUrl ? "blur" : "empty"}
                          blurDataURL={field.blurDataUrl ?? undefined}
                        />
                        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2">
                          {index === 0 ? (
                            <Badge tone="neutral" className="bg-surface">
                              Cover
                            </Badge>
                          ) : (
                            <span />
                          )}
                          {handle(`Reorder image ${index + 1}`)}
                        </div>
                      </div>
                      <Field
                        label={`Alt text for image ${index + 1}`}
                        required
                        id={controlId(`images.${index}.alt`)}
                        error={errors.images?.[index]?.alt?.message}
                      >
                        {(props) => (
                          <Input
                            {...props}
                            placeholder="e.g. Ash-glazed mug on a linen napkin"
                            {...register(`images.${index}.alt`)}
                          />
                        )}
                      </Field>
                      <div className="flex flex-wrap gap-2">
                        {index > 0 ? (
                          <Button type="button" variant="ghost" size="sm" onClick={() => move(index, 0)}>
                            <Star aria-hidden="true" size={16} strokeWidth={1.5} />
                            Make cover
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => remove(index)}
                          aria-label={`Remove image ${index + 1}`}
                        >
                          <Trash2 aria-hidden="true" size={16} strokeWidth={1.5} />
                          Remove
                        </Button>
                      </div>
                    </>
                  )}
                </SortableImage>
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      ) : null}
    </div>
  );
}

function SortableImage({
  id,
  reducedMotion,
  children,
}: {
  id: string;
  reducedMotion: boolean;
  children: (handle: (label: string) => ReactNode) => ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({
      id,
    });
  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition: reducedMotion ? undefined : transition,
      }}
      className={cn(
        "flex flex-col gap-3 rounded-md border border-border bg-surface p-3",
        isDragging && "relative z-10 shadow-float",
      )}
    >
      {children((label) => (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={label}
          className="flex size-8 cursor-grab touch-none items-center justify-center rounded-xs bg-surface text-ink focus-visible:focus-ring active:cursor-grabbing"
        >
          <GripVertical aria-hidden="true" size={16} strokeWidth={1.5} />
        </button>
      ))}
    </li>
  );
}
