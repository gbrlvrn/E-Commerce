"use client";

import { Check, CircleAlert, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Controller, type FieldErrors, type FieldPath, FormProvider, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { FormErrorSummary, type FormErrorSummaryItem } from "@/components/ui/form-error-summary";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useZodForm } from "@/lib/forms";
import { useUnsavedChanges } from "@/lib/hooks/use-unsaved-changes";
import {
  type ProductFormValues,
  productSchema,
  SEO_DESCRIPTION_MAX,
  SEO_TITLE_MAX,
  SLUG_PATTERN,
  slugify,
} from "@/lib/validations/product";

import { checkSlug, saveProduct } from "../actions";
import { skuFor } from "../variant-matrix";
import { ImageManager } from "./image-manager";
import { ProductFormIdContext } from "./form-ids";
import { VariantEditor } from "./variant-editor";

/** Top-level fields in the order they appear on the page, so the summary reads top to bottom. */
const FIELD_ORDER: readonly string[] = [
  "name",
  "slug",
  "summary",
  "description",
  "images",
  "options",
  "variants",
  "material",
  "dimensions",
  "materials",
  "care",
  "status",
  "featured",
  "collectionIds",
  "seoTitle",
  "seoDescription",
];

/** Every error message in RHF's nested error object, with the id of the control it belongs to. */
function summarize(
  errors: FieldErrors<ProductFormValues>,
  controlId: (path: string) => string,
): FormErrorSummaryItem[] {
  const items: FormErrorSummaryItem[] = [];
  const walk = (node: unknown, path: string[]) => {
    if (!node || typeof node !== "object") return;
    const { message, ref } = node as { message?: unknown; ref?: unknown };
    if (typeof message === "string" && message && (ref !== undefined || path.length > 0)) {
      const last = path.at(-1);
      // Errors on a whole list (or its root) point at the list's section.
      const target = last === "root" ? path.slice(0, -1) : path;
      items.push({ id: controlId(target.join(".")), message });
      if (last !== "root") return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (key === "ref" || key === "message" || key === "type" || key === "types") continue;
      walk(child, [...path, key]);
    }
  };
  walk(errors, []);
  const rank = (item: FormErrorSummaryItem) =>
    FIELD_ORDER.findIndex(
      (field) => item.id === controlId(field) || item.id.startsWith(`${controlId(field)}-`),
    );
  return items.toSorted((a, b) => rank(a) - rank(b));
}

type SlugStatus = "idle" | "checking" | "available" | "taken";

const STATUS_HELP: Record<ProductFormValues["status"], string> = {
  DRAFT: "Only staff can see it.",
  PUBLISHED: "Visible in the store.",
  ARCHIVED: "Hidden from the store; kept on past orders.",
};

interface ProductFormProps {
  productId?: string;
  initial: ProductFormValues;
  collections: { id: string; name: string }[];
  siteUrl: string;
}

export function ProductForm({ productId, initial, collections, siteUrl }: ProductFormProps) {
  // Unique per form: see form-ids.ts.
  const idPrefix = `product-${useId().replaceAll(":", "")}`;
  const controlId = (path: string) => `${idPrefix}-${path.replaceAll(".", "-")}`;
  const router = useRouter();
  const methods = useZodForm(productSchema, { defaultValues: initial });
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isDirty, isSubmitting, submitCount },
  } = methods;
  const guard = useUnsavedChanges(isDirty);
  const [serverError, setServerError] = useState<string | null>(null);
  const [slugEdited, setSlugEdited] = useState(Boolean(productId));
  const lastName = useRef(initial.name);

  /** New variants follow the name (slug and SKUs) until someone types their own. */
  function onNameChange(name: string) {
    if (!slugEdited) {
      setValue("slug", slugify(name), { shouldDirty: true });
      clearErrors("slug");
    }
    getValues("variants").forEach((variant, index) => {
      if (variant.variantId) return;
      const values = Object.values(variant.options);
      if (variant.sku === "" || variant.sku === skuFor(lastName.current, values)) {
        setValue(`variants.${index}.sku`, skuFor(name, values), { shouldDirty: true });
      }
    });
    lastName.current = name;
  }
  const [slugCheck, setSlugCheck] = useState<{ slug: string; available: boolean } | null>(null);
  const slug = useWatch({ control, name: "slug" });
  const needsCheck = SLUG_PATTERN.test(slug) && !(productId && slug === initial.slug);
  const slugStatus: SlugStatus = !needsCheck
    ? "idle"
    : slugCheck?.slug === slug
      ? slugCheck.available
        ? "available"
        : "taken"
      : "checking";

  // Live uniqueness check, debounced; the save checks again on the server.
  useEffect(() => {
    if (!needsCheck) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const result = await checkSlug(slug, productId);
      if (cancelled || !result.ok) return;
      setSlugCheck({ slug, available: result.data.available });
      if (!result.data.available) {
        setError("slug", {
          type: "taken",
          message: "Another product already uses this URL. Choose a different slug.",
        });
      }
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [needsCheck, slug, productId, setError]);

  const onSubmit = handleSubmit(async () => {
    setServerError(null);
    if (slugStatus === "taken") {
      setError(
        "slug",
        { type: "taken", message: "Another product already uses this URL. Choose a different slug." },
        { shouldFocus: true },
      );
      return;
    }
    // The server re-validates the raw input: the resolver's output has prices in cents already.
    const result = await saveProduct(getValues(), productId);
    if (!result.ok) {
      let focused = false;
      for (const [path, messages] of Object.entries(result.fieldErrors ?? {})) {
        const message = messages?.[0];
        if (!message) continue;
        setError(
          path as FieldPath<ProductFormValues>,
          { type: "server", message },
          { shouldFocus: !focused },
        );
        focused = true;
      }
      setServerError(result.error);
      return;
    }
    guard.allowLeave();
    if (productId) {
      toast.success("Product saved");
      // The page remounts the form with what was stored (new variant ids, normalized values).
      router.refresh();
    } else {
      toast.success("Product created");
      router.replace(`/admin/products/${result.data.id}`);
    }
  });

  const summary = summarize(errors, controlId);

  return (
    <FormProvider {...methods}>
      <ProductFormIdContext value={idPrefix}>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
          {serverError && summary.length === 0 ? <FormAlert>{serverError}</FormAlert> : null}
          <FormErrorSummary errors={summary} submitCount={submitCount} />

          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="flex flex-col gap-6">
              <Section title="Basics">
                <Field label="Name" required id={controlId("name")} error={errors.name?.message}>
                  {(props) => (
                    <Input
                      {...props}
                      {...register("name", {
                        onChange: (event: { target: { value: string } }) => onNameChange(event.target.value),
                      })}
                    />
                  )}
                </Field>
                <Field
                  label="URL slug"
                  required
                  id={controlId("slug")}
                  error={errors.slug?.message}
                  description={
                    <span aria-live="polite" className="inline-flex items-center gap-1">
                      {slugStatus === "checking" ? "Checking…" : null}
                      {slugStatus === "available" ? (
                        <>
                          <Check aria-hidden="true" size={12} strokeWidth={2} className="text-success" />
                          Available
                        </>
                      ) : null}
                      {slugStatus === "idle"
                        ? `${siteUrl.replace(/^https?:\/\//, "")}/products/${slug || "…"}`
                        : null}
                    </span>
                  }
                >
                  {(props) => (
                    <Input
                      {...props}
                      spellCheck={false}
                      className="font-mono"
                      {...register("slug", { onChange: () => setSlugEdited(true) })}
                    />
                  )}
                </Field>
                <Field
                  label="Summary"
                  required
                  id={controlId("summary")}
                  error={errors.summary?.message}
                  description="One line under the name on product cards."
                >
                  {(props) => <Input {...props} {...register("summary")} />}
                </Field>
                <Field
                  label="Description"
                  required
                  id={controlId("description")}
                  error={errors.description?.message}
                >
                  {(props) => <Textarea {...props} rows={6} {...register("description")} />}
                </Field>
              </Section>

              <Section title="Images">
                <ImageManager />
              </Section>

              <Section title="Options and variants">
                <VariantEditor />
              </Section>

              <Section title="Details">
                <div className="grid grid-cols-[minmax(0,1fr)] gap-6 sm:grid-cols-2">
                  <Field
                    label="Primary material"
                    required
                    id={controlId("material")}
                    error={errors.material?.message}
                    description="Used by the shop’s material filter."
                  >
                    {(props) => <Input {...props} placeholder="Stoneware" {...register("material")} />}
                  </Field>
                  <Field
                    label="Dimensions"
                    required
                    id={controlId("dimensions")}
                    error={errors.dimensions?.message}
                  >
                    {(props) => (
                      <Input {...props} placeholder="9 cm tall, 350 ml" {...register("dimensions")} />
                    )}
                  </Field>
                </div>
                <Field
                  label="Materials"
                  required
                  id={controlId("materials")}
                  error={errors.materials?.message}
                >
                  {(props) => <Textarea {...props} rows={3} {...register("materials")} />}
                </Field>
                <Field label="Care" required id={controlId("care")} error={errors.care?.message}>
                  {(props) => <Textarea {...props} rows={3} {...register("care")} />}
                </Field>
              </Section>
            </div>

            <div className="flex flex-col gap-6">
              <Section title="Status">
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <Field
                      label="Status"
                      hideLabel
                      id={controlId("status")}
                      description={STATUS_HELP[field.value]}
                    >
                      {(props) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger {...props} ref={field.ref} onBlur={field.onBlur}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="DRAFT">Draft</SelectItem>
                            <SelectItem value="PUBLISHED">Published</SelectItem>
                            <SelectItem value="ARCHIVED">Archived</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </Field>
                  )}
                />
                {productId && initial.status === "PUBLISHED" ? (
                  <Link
                    href={`/products/${initial.slug}`}
                    target="_blank"
                    className="inline-flex w-fit items-center gap-1 rounded-xs text-sm text-ink-muted hover:text-ink focus-visible:focus-ring"
                  >
                    View in store <ExternalLink aria-hidden="true" size={12} strokeWidth={1.5} />
                    <span className="sr-only">(opens in a new tab)</span>
                  </Link>
                ) : null}
              </Section>

              <Section title="Organization">
                <Controller
                  control={control}
                  name="featured"
                  render={({ field }) => (
                    <div className="flex items-start gap-3">
                      <Checkbox
                        id={controlId("featured")}
                        ref={field.ref}
                        checked={field.value}
                        onCheckedChange={(checked) => field.onChange(checked === true)}
                      />
                      <Label htmlFor={controlId("featured")} className="font-normal">
                        Featured on the home page
                      </Label>
                    </div>
                  )}
                />
                <Controller
                  control={control}
                  name="collectionIds"
                  render={({ field }) => (
                    <fieldset className="flex flex-col gap-3">
                      <legend className="mb-3 text-sm font-medium">Collections</legend>
                      {collections.map((collection) => {
                        const id = `${controlId("collectionIds")}-${collection.id}`;
                        return (
                          <div key={collection.id} className="flex items-start gap-3">
                            <Checkbox
                              id={id}
                              checked={field.value.includes(collection.id)}
                              onCheckedChange={(checked) =>
                                field.onChange(
                                  checked === true
                                    ? [...field.value, collection.id]
                                    : field.value.filter((value) => value !== collection.id),
                                )
                              }
                            />
                            <Label htmlFor={id} className="font-normal">
                              {collection.name}
                            </Label>
                          </div>
                        );
                      })}
                    </fieldset>
                  )}
                />
              </Section>

              <Section title="Search engine listing">
                <SeoPreview siteUrl={siteUrl} />
                <Field
                  label="Page title"
                  id={controlId("seoTitle")}
                  error={errors.seoTitle?.message}
                  description="Leave empty to use the product name."
                  labelAction={<Counter name="seoTitle" max={SEO_TITLE_MAX} />}
                >
                  {(props) => <Input {...props} {...register("seoTitle")} />}
                </Field>
                <Field
                  label="Meta description"
                  id={controlId("seoDescription")}
                  error={errors.seoDescription?.message}
                  description="Leave empty to use the summary."
                  labelAction={<Counter name="seoDescription" max={SEO_DESCRIPTION_MAX} />}
                >
                  {(props) => <Textarea {...props} rows={3} {...register("seoDescription")} />}
                </Field>
              </Section>
            </div>
          </div>

          <div
            data-sticky-actions
            className="sticky bottom-0 z-20 -mx-4 border-t border-border bg-bg px-4 py-3 md:-mx-8 md:px-8 print:hidden"
          >
            <div className="flex items-center justify-end gap-3">
              <p className="mr-auto flex items-center gap-2 text-sm text-ink-muted" aria-live="polite">
                {isDirty ? (
                  <>
                    <CircleAlert aria-hidden="true" size={16} strokeWidth={1.5} className="text-warning" />
                    Unsaved changes
                  </>
                ) : productId ? (
                  "All changes saved"
                ) : null}
              </p>
              <Button
                type="button"
                variant="ghost"
                disabled={!isDirty || isSubmitting}
                onClick={() => {
                  guard.allowLeave();
                  window.location.reload();
                }}
              >
                Discard
              </Button>
              <Button type="submit" variant="primary" loading={isSubmitting}>
                {productId ? "Save" : "Create product"}
              </Button>
            </div>
          </div>
        </form>

        <Dialog open={guard.pendingHref !== null} onOpenChange={(open) => (open ? null : guard.stay())}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Leave without saving?</DialogTitle>
              <DialogDescription>Your changes to this product will be lost.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="ghost" onClick={guard.stay}>
                Keep editing
              </Button>
              <Button variant="danger" onClick={guard.leave}>
                Leave and discard
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </ProductFormIdContext>
    </FormProvider>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const headingId = `${slugify(title)}-heading`;
  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-6 rounded-md border border-border bg-surface p-6"
    >
      <h2 id={headingId} className="text-base font-medium">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Counter({ name, max }: { name: "seoTitle" | "seoDescription"; max: number }) {
  const value = useWatch<ProductFormValues, typeof name>({ name });
  const length = value.trim().length;
  return (
    <span className={`font-mono text-xs tabular ${length > max ? "text-danger" : "text-ink-muted"}`}>
      {length}/{max}
    </span>
  );
}

/** Roughly how a search result will look. */
function SeoPreview({ siteUrl }: { siteUrl: string }) {
  const [seoTitle, seoDescription, name, summary, slug] = useWatch<
    ProductFormValues,
    ["seoTitle", "seoDescription", "name", "summary", "slug"]
  >({ name: ["seoTitle", "seoDescription", "name", "summary", "slug"] });
  const title =
    seoTitle.trim() || (name.trim() ? `${name.trim()} · Nord & Clay` : "Product name · Nord & Clay");
  const description = seoDescription.trim() || summary.trim() || "The summary appears here.";
  const host = siteUrl.replace(/^https?:\/\//, "");
  return (
    <div
      aria-label="Search result preview"
      role="group"
      className="rounded-md border border-border bg-bg p-4"
    >
      <p className="truncate text-xs text-ink-muted">
        {host} › products › {slug || "…"}
      </p>
      <p className="mt-1 line-clamp-1 text-base text-info">{title}</p>
      <p className="mt-1 line-clamp-2 text-sm text-ink-muted">{description}</p>
    </div>
  );
}
