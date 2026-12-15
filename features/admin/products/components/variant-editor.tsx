"use client";

import { Plus, RefreshCw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { useProductControlId } from "./form-ids";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { normalizeText } from "@/lib/validations/common";
import type { ProductFormValues } from "@/lib/validations/product";

import { emptyVariant } from "../form-values";
import {
  MAX_OPTIONS,
  MAX_VARIANTS,
  type OptionDef,
  combinations,
  optionKey,
  skuFor,
  syncVariants,
} from "../variant-matrix";

/** The options as the matrix sees them, or null while one is incomplete. */
function readOptions(options: ProductFormValues["options"]): OptionDef[] | null {
  const parsed = options.map((option) => ({
    name: normalizeText(option.name),
    values: [...new Set(option.values.split(",").map(normalizeText).filter(Boolean))],
  }));
  const names = parsed.map((option) => option.name.toLowerCase());
  if (parsed.some((option) => !option.name || option.values.length === 0)) return null;
  if (new Set(names).size !== names.length) return null;
  return parsed;
}

/** Options (Glaze: Ash, Moss) and the variant rows they multiply into. */
export function VariantEditor() {
  const controlId = useProductControlId();
  const {
    control,
    register,
    getValues,
    setValue,
    formState: { errors },
  } = useFormContext<ProductFormValues>();
  const optionRows = useFieldArray({ control, name: "options" });
  const variantRows = useFieldArray({ control, name: "variants" });
  const options = useWatch({ control, name: "options" });
  const variants = useWatch({ control, name: "variants" });
  const productName = useWatch({ control, name: "name" });

  const parsed = readOptions(options);
  const names = parsed?.map((option) => option.name) ?? [];
  const matrix = parsed ? combinations(parsed) : [];
  const expected = new Set(matrix.map((values) => optionKey(values, names)));
  const inSync =
    parsed !== null &&
    variants.length === matrix.length &&
    variants.every(
      (variant) =>
        Object.keys(variant.options).length === names.length &&
        expected.has(optionKey(variant.options, names)),
    );
  const tooMany = matrix.length > MAX_VARIANTS;

  function rebuild() {
    if (!parsed || tooMany) return;
    const current = getValues("variants");
    const template = current[0];
    const next = syncVariants(parsed, current, (values) => ({
      ...emptyVariant(values),
      sku: skuFor(
        getValues("name"),
        names.map((name) => values[name] ?? ""),
      ),
      price: template?.price ?? "",
      compareAt: template?.compareAt ?? "",
      lowStockThreshold: template?.lowStockThreshold ?? "5",
    }));
    variantRows.replace(next);
  }

  function copyFirstPrice() {
    const [first] = getValues("variants");
    if (!first) return;
    variants.forEach((_, index) => {
      if (index === 0) return;
      setValue(`variants.${index}.price`, first.price, { shouldDirty: true, shouldValidate: true });
      setValue(`variants.${index}.compareAt`, first.compareAt, { shouldDirty: true, shouldValidate: true });
    });
  }

  const variantsError = errors.variants?.message ?? errors.variants?.root?.message;
  const optionsError = errors.options?.message ?? errors.options?.root?.message;

  return (
    <div className="flex flex-col gap-8">
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-sm font-medium">Options</legend>
        <p id={controlId("options")} tabIndex={-1} className="text-sm text-ink-muted outline-none">
          Things a customer chooses, like glaze or size. Leave empty for a product that comes one way.
        </p>
        {optionRows.fields.map((field, index) => (
          <div
            key={field.id}
            className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]"
          >
            <Field
              label={`Option ${index + 1} name`}
              id={controlId(`options.${index}.name`)}
              error={errors.options?.[index]?.name?.message}
            >
              {(props) => <Input {...props} placeholder="Glaze" {...register(`options.${index}.name`)} />}
            </Field>
            <Field
              label={`Option ${index + 1} values`}
              id={controlId(`options.${index}.values`)}
              error={errors.options?.[index]?.values?.message}
              description="Separate values with commas."
            >
              {(props) => (
                <Input {...props} placeholder="Ash, Moss, Chalk" {...register(`options.${index}.values`)} />
              )}
            </Field>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="sm:mt-8"
              onClick={() => optionRows.remove(index)}
              aria-label={`Remove option ${index + 1}`}
            >
              <Trash2 aria-hidden="true" size={16} strokeWidth={1.5} />
            </Button>
          </div>
        ))}
        {optionsError ? <p className="text-sm text-danger">{optionsError}</p> : null}
        {optionRows.fields.length < MAX_OPTIONS ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="self-start"
            onClick={() => optionRows.append({ name: "", values: "" }, { shouldFocus: true })}
          >
            <Plus aria-hidden="true" size={16} strokeWidth={1.5} />
            Add an option
          </Button>
        ) : null}
      </fieldset>

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id={controlId("variants")} tabIndex={-1} className="text-sm font-medium outline-none">
            Variants ({variants.length})
          </h3>
          {variants.length > 1 ? (
            <Button type="button" variant="ghost" size="sm" onClick={copyFirstPrice}>
              Copy the first price to all
            </Button>
          ) : null}
        </div>

        {!inSync ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-warning/40 bg-warning-soft p-4 text-sm"
          >
            <p>
              {parsed === null
                ? "Finish the options (a name and at least one value each, no repeated names) to update the variants."
                : tooMany
                  ? `These options make ${matrix.length} variants. A product can have at most ${MAX_VARIANTS}.`
                  : `The options make ${matrix.length} ${matrix.length === 1 ? "variant" : "variants"}. Update the list to match. Variants that still fit keep their prices, SKUs and stock.`}
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={rebuild}
              disabled={parsed === null || tooMany}
            >
              <RefreshCw aria-hidden="true" size={16} strokeWidth={1.5} />
              Update variants
            </Button>
          </div>
        ) : null}
        {variantsError ? <p className="text-sm text-danger">{variantsError}</p> : null}

        <ul className="flex flex-col gap-3">
          {variantRows.fields.map((field, index) => {
            const variant = variants[index];
            const title = variant ? Object.values(variant.options).join(" / ") || "Default" : "";
            const rowErrors = errors.variants?.[index];
            const existing = Boolean(variant?.variantId);
            return (
              <li key={field.id} className="rounded-md border border-border p-4">
                <p className="mb-3 text-sm font-medium">{title}</p>
                <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))]">
                  <Field
                    label="SKU"
                    required
                    id={controlId(`variants.${index}.sku`)}
                    error={rowErrors?.sku?.message}
                  >
                    {(props) => (
                      <Input
                        {...props}
                        className="font-mono uppercase"
                        spellCheck={false}
                        placeholder={skuFor(productName, Object.values(variant?.options ?? {}))}
                        aria-label={`SKU for ${title}`}
                        {...register(`variants.${index}.sku`)}
                      />
                    )}
                  </Field>
                  <Field
                    label="Price (₱)"
                    required
                    id={controlId(`variants.${index}.price`)}
                    error={rowErrors?.price?.message}
                  >
                    {(props) => (
                      <Input
                        {...props}
                        inputMode="decimal"
                        placeholder="1250"
                        aria-label={`Price for ${title}, in pesos`}
                        {...register(`variants.${index}.price`)}
                      />
                    )}
                  </Field>
                  <Field
                    label="Compare-at (₱)"
                    id={controlId(`variants.${index}.compareAt`)}
                    error={rowErrors?.compareAt?.message}
                  >
                    {(props) => (
                      <Input
                        {...props}
                        inputMode="decimal"
                        aria-label={`Compare-at price for ${title}, in pesos (optional)`}
                        {...register(`variants.${index}.compareAt`)}
                      />
                    )}
                  </Field>
                  {existing ? (
                    <div className="flex flex-col gap-2">
                      <p className="text-sm font-medium">Stock</p>
                      <p className="flex h-[40px] items-center gap-2 text-sm">
                        <span className="font-mono tabular">{variant?.stock}</span>
                        <Link
                          href={`/admin/inventory?q=${encodeURIComponent(variant?.sku ?? "")}`}
                          className="rounded-xs text-ink-muted underline underline-offset-4 hover:text-ink focus-visible:focus-ring"
                        >
                          Adjust<span className="sr-only"> stock for {title}</span>
                        </Link>
                      </p>
                    </div>
                  ) : (
                    <Field
                      label="Opening stock"
                      id={controlId(`variants.${index}.stock`)}
                      error={rowErrors?.stock?.message}
                    >
                      {(props) => (
                        <Input
                          {...props}
                          inputMode="numeric"
                          aria-label={`Opening stock for ${title}`}
                          {...register(`variants.${index}.stock`)}
                        />
                      )}
                    </Field>
                  )}
                  <Field
                    label="Low-stock alert"
                    id={controlId(`variants.${index}.lowStockThreshold`)}
                    error={rowErrors?.lowStockThreshold?.message}
                  >
                    {(props) => (
                      <Input
                        {...props}
                        inputMode="numeric"
                        aria-label={`Low-stock alert for ${title}`}
                        {...register(`variants.${index}.lowStockThreshold`)}
                      />
                    )}
                  </Field>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
