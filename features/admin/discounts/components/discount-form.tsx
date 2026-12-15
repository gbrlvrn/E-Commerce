"use client";

import { CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useId, useState } from "react";
import { Controller, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem, Switch } from "@/components/ui/checkbox";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useZodForm } from "@/lib/forms";
import { useUnsavedChanges } from "@/lib/hooks/use-unsaved-changes";
import { discountFormSchema, type DiscountFormValues } from "@/lib/validations/discount";

import { saveDiscount } from "../actions";

type FieldName = keyof DiscountFormValues;

const FIELD_ORDER: readonly FieldName[] = [
  "code",
  "description",
  "type",
  "value",
  "scope",
  "collectionId",
  "productId",
  "minSubtotal",
  "startsAt",
  "endsAt",
  "usageLimit",
  "perCustomerLimit",
  "active",
];

const SCOPE_LABELS = { ALL: "Whole store", COLLECTION: "One collection", PRODUCT: "One product" } as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-md border border-border bg-surface p-6">
      <h2 className="text-sm font-medium">{title}</h2>
      {children}
    </section>
  );
}

export function DiscountForm({
  discountId,
  initial,
  usageCount,
  options,
}: {
  discountId?: string;
  initial: DiscountFormValues;
  usageCount: number;
  options: { collections: { id: string; name: string }[]; products: { id: string; name: string }[] };
}) {
  // Unique per form: Next keeps the previous page mounted (hidden) for instant back navigation,
  // so the new-discount and edit forms can both be in the document. Fixed ids would collide.
  const idPrefix = `discount-${useId().replaceAll(":", "")}`;
  const controlId = (name: FieldName | `type-${string}` | "active-help") => `${idPrefix}-${name}`;
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useZodForm(discountFormSchema, { defaultValues: initial });
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setError,
    formState: { errors, isDirty, isSubmitting, submitCount },
  } = form;
  const guard = useUnsavedChanges(isDirty && !isSubmitting);
  const [type, scope] = useWatch({ control, name: ["type", "scope"] });
  const codeLocked = usageCount > 0;

  const summary: FormErrorSummaryItem[] = FIELD_ORDER.flatMap((name) => {
    const message = errors[name]?.message;
    return message ? [{ id: controlId(name), message }] : [];
  });

  return (
    <>
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={handleSubmit(async () => {
          setServerError(null);
          const result = await saveDiscount(getValues(), discountId);
          if (!result.ok) {
            let applied = false;
            for (const [path, messages] of Object.entries(result.fieldErrors ?? {})) {
              const name = FIELD_ORDER.find((field) => field === path);
              const message = messages?.[0];
              if (name && message) {
                setError(name, { message }, { shouldFocus: !applied });
                applied = true;
              }
            }
            if (!applied) setServerError(result.error);
            return;
          }
          guard.allowLeave();
          toast.success(discountId ? "Discount saved" : "Discount created");
          if (discountId) {
            form.reset(getValues());
            router.refresh();
          } else {
            router.replace(`/admin/discounts/${result.data.id}`);
          }
        })}
      >
        <FormErrorSummary errors={summary} submitCount={submitCount} />
        {serverError ? <FormAlert>{serverError}</FormAlert> : null}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <div className="flex min-w-0 flex-col gap-6">
            <Section title="Code">
              <Field
                label="Code"
                id={controlId("code")}
                required
                error={errors.code?.message}
                description={
                  codeLocked
                    ? "Used on orders already, so it can’t be renamed."
                    : "What customers type at checkout: 3 to 20 letters, numbers or hyphens."
                }
              >
                {(props) => (
                  <Input
                    {...props}
                    autoComplete="off"
                    spellCheck={false}
                    readOnly={codeLocked}
                    className="font-mono uppercase"
                    {...register("code")}
                  />
                )}
              </Field>
              <Field
                label="Description"
                id={controlId("description")}
                required
                error={errors.description?.message}
                description="Shown to customers when the code applies, e.g. “10% off your first order”."
              >
                {(props) => <Input {...props} {...register("description")} />}
              </Field>
            </Section>

            <Section title="Value">
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <fieldset>
                    <legend className="mb-3 text-sm font-medium">Type</legend>
                    <RadioGroup
                      id={controlId("type")}
                      value={field.value}
                      onValueChange={(value) => field.onChange(value)}
                      className="sm:grid-cols-2"
                    >
                      {(["PERCENTAGE", "FIXED"] as const).map((value) => (
                        <div key={value} className="flex items-center gap-3">
                          <RadioGroupItem value={value} id={controlId(`type-${value}`)} />
                          <Label htmlFor={controlId(`type-${value}`)}>
                            {value === "PERCENTAGE" ? "Percentage" : "Fixed amount"}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </fieldset>
                )}
              />
              <Field
                label={type === "PERCENTAGE" ? "Percent off" : "Amount off (₱)"}
                id={controlId("value")}
                required
                error={errors.value?.message}
                description={
                  type === "PERCENTAGE" ? "A whole number from 1 to 100." : "Taken off the eligible items."
                }
              >
                {(props) => (
                  <Input {...props} inputMode="decimal" autoComplete="off" {...register("value")} />
                )}
              </Field>
              <Field
                label="Minimum spend (₱)"
                id={controlId("minSubtotal")}
                error={errors.minSubtotal?.message}
                description="Leave empty for no minimum."
              >
                {(props) => (
                  <Input {...props} inputMode="decimal" autoComplete="off" {...register("minSubtotal")} />
                )}
              </Field>
            </Section>

            <Section title="Applies to">
              <Controller
                control={control}
                name="scope"
                render={({ field }) => (
                  <Field label="Applies to" id={controlId("scope")}>
                    {(props) => (
                      <Select
                        value={field.value}
                        onValueChange={(value) => {
                          field.onChange(value);
                          field.onBlur();
                        }}
                      >
                        <SelectTrigger {...props} ref={field.ref}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(["ALL", "COLLECTION", "PRODUCT"] as const).map((value) => (
                            <SelectItem key={value} value={value}>
                              {SCOPE_LABELS[value]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </Field>
                )}
              />
              {scope === "COLLECTION" || scope === "PRODUCT" ? (
                <Controller
                  key={scope}
                  control={control}
                  name={scope === "COLLECTION" ? "collectionId" : "productId"}
                  render={({ field }) => (
                    <Field
                      label={scope === "COLLECTION" ? "Collection" : "Product"}
                      id={controlId(field.name)}
                      required
                      error={errors[field.name]?.message}
                    >
                      {(props) => (
                        <Select
                          value={field.value || undefined}
                          onValueChange={(value) => {
                            field.onChange(value);
                            field.onBlur();
                          }}
                        >
                          <SelectTrigger {...props} ref={field.ref}>
                            <SelectValue
                              placeholder={
                                scope === "COLLECTION" ? "Choose a collection" : "Choose a product"
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {(scope === "COLLECTION" ? options.collections : options.products).map(
                              (option) => (
                                <SelectItem key={option.id} value={option.id}>
                                  {option.name}
                                </SelectItem>
                              ),
                            )}
                          </SelectContent>
                        </Select>
                      )}
                    </Field>
                  )}
                />
              ) : null}
            </Section>
          </div>

          <div className="flex min-w-0 flex-col gap-6">
            <Section title="Status">
              <Controller
                control={control}
                name="active"
                render={({ field }) => (
                  <div className="flex items-center justify-between gap-4">
                    <Label htmlFor={controlId("active")}>Active</Label>
                    <Switch
                      id={controlId("active")}
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked)}
                      aria-describedby={controlId("active-help")}
                    />
                  </div>
                )}
              />
              <p id={controlId("active-help")} className="text-xs text-ink-muted">
                Switched off, the code stops working at once, even inside its dates.
              </p>
            </Section>

            <Section title="Dates">
              <Field
                label="Starts"
                id={controlId("startsAt")}
                error={errors.startsAt?.message}
                description="Manila time. Leave empty to start now."
              >
                {(props) => <Input {...props} type="datetime-local" {...register("startsAt")} />}
              </Field>
              <Field
                label="Ends"
                id={controlId("endsAt")}
                error={errors.endsAt?.message}
                description="Leave empty to run until switched off."
              >
                {(props) => <Input {...props} type="datetime-local" {...register("endsAt")} />}
              </Field>
            </Section>

            <Section title="Limits">
              <Field
                label="Total uses"
                id={controlId("usageLimit")}
                error={errors.usageLimit?.message}
                description={`Leave empty for no limit.${usageCount > 0 ? ` Used ${usageCount} times so far.` : ""}`}
              >
                {(props) => (
                  <Input {...props} inputMode="numeric" autoComplete="off" {...register("usageLimit")} />
                )}
              </Field>
              <Field
                label="Uses per customer"
                id={controlId("perCustomerLimit")}
                error={errors.perCustomerLimit?.message}
                description="Counted by email. Leave empty for no limit."
              >
                {(props) => (
                  <Input
                    {...props}
                    inputMode="numeric"
                    autoComplete="off"
                    {...register("perCustomerLimit")}
                  />
                )}
              </Field>
            </Section>
          </div>
        </div>

        <div
          data-sticky-actions
          className="sticky bottom-0 z-20 -mx-4 border-t border-border bg-bg px-4 py-3 md:-mx-8 md:px-8"
        >
          <div className="flex items-center justify-end gap-3">
            <p className="mr-auto flex items-center gap-2 text-sm text-ink-muted" aria-live="polite">
              {isDirty ? (
                <>
                  <CircleAlert aria-hidden="true" size={16} strokeWidth={1.5} className="text-warning" />
                  Unsaved changes
                </>
              ) : discountId ? (
                "All changes saved"
              ) : null}
            </p>
            <Button
              type="button"
              variant="ghost"
              disabled={!isDirty || isSubmitting}
              onClick={() => form.reset(initial)}
            >
              Discard
            </Button>
            <Button type="submit" variant="primary" loading={isSubmitting}>
              {discountId ? "Save" : "Create discount"}
            </Button>
          </div>
        </div>
      </form>

      <Dialog open={guard.pendingHref !== null} onOpenChange={(open) => (open ? null : guard.stay())}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Leave without saving?</DialogTitle>
            <DialogDescription>Your changes to this discount will be lost.</DialogDescription>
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
    </>
  );
}
