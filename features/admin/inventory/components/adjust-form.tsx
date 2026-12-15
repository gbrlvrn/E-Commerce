"use client";

import { useState } from "react";
import { Controller, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { applyErrors, useZodForm } from "@/lib/forms";
import type { Result } from "@/lib/result";
import { cn } from "@/lib/utils";
import {
  ADJUST_MODES,
  type AdjustFormValues,
  type AdjustMode,
  adjustFormSchema,
  applyAdjustment,
  MANUAL_REASONS,
  REASON_LABELS,
} from "@/lib/validations/inventory";

const MODE_LABELS: Record<AdjustMode, string> = { set: "Set to", add: "Add", remove: "Remove" };

interface AdjustFormProps {
  /** Known for a single variant: prefills "Set to" and previews the result. */
  currentStock?: number;
  submitLabel: string;
  onSubmit: (values: AdjustFormValues) => Promise<Result<unknown>>;
  onDone: () => void;
  onCancel: () => void;
}

/** Set, add or remove stock with a required reason. Used inline and for bulk changes. */
export function AdjustForm({ currentStock, submitLabel, onSubmit, onDone, onCancel }: AdjustFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useZodForm(adjustFormSchema, {
    defaultValues: {
      mode: currentStock === undefined ? "add" : "set",
      quantity: currentStock === undefined ? "" : String(currentStock),
      reason: undefined,
      note: "",
    },
  });
  const [mode, quantity] = useWatch({ control, name: ["mode", "quantity"] });
  const amount = /^\d+$/.test(quantity.trim()) ? Number(quantity) : null;
  const preview =
    currentStock !== undefined && amount !== null ? applyAdjustment(currentStock, mode, amount) : null;

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(async () => {
        setServerError(null);
        const result = await onSubmit(getValues());
        if (result.ok) {
          onDone();
          return;
        }
        if (!applyErrors(["quantity", "reason", "note"] as const, result.fieldErrors, setError)) {
          setServerError(result.error);
        }
      })}
    >
      {serverError ? <FormAlert>{serverError}</FormAlert> : null}
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Change</legend>
        <div className="inline-flex rounded-sm border border-border p-1">
          {ADJUST_MODES.map((value) => (
            <label
              key={value}
              className={cn(
                "cursor-pointer rounded-xs px-3 py-1 text-sm has-[:focus-visible]:focus-ring",
                mode === value ? "bg-ink text-bg" : "text-ink-muted hover:text-ink",
              )}
            >
              <input
                type="radio"
                value={value}
                className="sr-only"
                // Roving tab stop: dialogs focus their first tabbable element, which should be the checked mode.
                tabIndex={mode === value ? 0 : -1}
                {...register("mode", {
                  // "Set to" starts from the current count; add and remove start empty.
                  onChange: () =>
                    setValue(
                      "quantity",
                      value === "set" && currentStock !== undefined ? String(currentStock) : "",
                    ),
                })}
              />
              {MODE_LABELS[value]}
            </label>
          ))}
        </div>
      </fieldset>
      <Field
        label={mode === "set" ? "New stock" : "Quantity"}
        required
        error={errors.quantity?.message}
        description={
          preview === null ? undefined : preview < 0 ? (
            <span className="text-danger">Only {currentStock} in stock.</span>
          ) : (
            `${currentStock} → ${preview}`
          )
        }
      >
        {(props) => <Input {...props} inputMode="numeric" autoComplete="off" {...register("quantity")} />}
      </Field>
      <Controller
        control={control}
        name="reason"
        render={({ field }) => (
          <Field label="Reason" required error={errors.reason?.message}>
            {(props) => (
              <Select
                value={field.value ?? ""}
                onValueChange={(value) => {
                  field.onChange(value);
                  field.onBlur();
                }}
              >
                <SelectTrigger {...props} ref={field.ref}>
                  <SelectValue placeholder="Why is it changing?" />
                </SelectTrigger>
                <SelectContent>
                  {MANUAL_REASONS.map((reason) => (
                    <SelectItem key={reason} value={reason}>
                      {REASON_LABELS[reason]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Field>
        )}
      />
      <Field label="Note" error={errors.note?.message} description="Optional. Shown in the stock history.">
        {(props) => <Input {...props} autoComplete="off" {...register("note")} />}
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" size="sm" loading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
