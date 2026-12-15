"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { useZodForm } from "@/lib/forms";
import { storeSettingsSchema, type StoreSettingsValues } from "@/lib/validations/settings";

import { saveStoreSettings } from "../actions";

const FIELDS = [
  "supportEmail",
  "flatShipping",
  "freeShippingThreshold",
  "vipLifetimeValue",
  "atRiskDays",
] as const;

function Group({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-6 border-b border-border py-8 first:pt-0 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
      <div>
        <h2 className="text-sm font-medium">{title}</h2>
        <p className="mt-1 text-sm text-ink-muted">{description}</p>
      </div>
      <div className="flex max-w-md flex-col gap-4">{children}</div>
    </section>
  );
}

export function StoreSettingsForm({ initial }: { initial: StoreSettingsValues }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useZodForm(storeSettingsSchema, { defaultValues: initial });
  const {
    register,
    handleSubmit,
    getValues,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = form;

  return (
    <form
      noValidate
      onSubmit={handleSubmit(async () => {
        setServerError(null);
        const values = getValues();
        const result = await saveStoreSettings(values);
        if (!result.ok) {
          let applied = false;
          for (const [path, messages] of Object.entries(result.fieldErrors ?? {})) {
            const name = FIELDS.find((field) => field === path);
            if (name && messages?.[0]) {
              setError(name, { message: messages[0] }, { shouldFocus: !applied });
              applied = true;
            }
          }
          if (!applied) setServerError(result.error);
          return;
        }
        toast.success("Settings saved");
        form.reset(values);
        router.refresh();
      })}
    >
      {serverError ? (
        <div className="mb-6">
          <FormAlert>{serverError}</FormAlert>
        </div>
      ) : null}
      <Group title="Contact" description="Messages from the contact form are sent here.">
        <Field
          label="Contact form inbox"
          id="settings-supportEmail"
          required
          error={errors.supportEmail?.message}
        >
          {(props) => <Input {...props} type="email" autoComplete="off" {...register("supportEmail")} />}
        </Field>
      </Group>
      <Group
        title="Shipping"
        description="Charged on every order under the free-shipping amount. Changes apply to carts straight away."
      >
        <Field
          label="Flat shipping fee (₱)"
          id="settings-flatShipping"
          required
          error={errors.flatShipping?.message}
        >
          {(props) => (
            <Input {...props} inputMode="decimal" autoComplete="off" {...register("flatShipping")} />
          )}
        </Field>
        <Field
          label="Free shipping from (₱)"
          id="settings-freeShippingThreshold"
          required
          error={errors.freeShippingThreshold?.message}
          description="Order subtotal after discounts. Use 0 to always ship free."
        >
          {(props) => (
            <Input {...props} inputMode="decimal" autoComplete="off" {...register("freeShippingThreshold")} />
          )}
        </Field>
      </Group>
      <Group
        title="Customer segments"
        description="How the customers list decides who is VIP and who is at risk."
      >
        <Field
          label="VIP from lifetime spend of (₱)"
          id="settings-vipLifetimeValue"
          required
          error={errors.vipLifetimeValue?.message}
        >
          {(props) => (
            <Input {...props} inputMode="decimal" autoComplete="off" {...register("vipLifetimeValue")} />
          )}
        </Field>
        <Field
          label="At risk after (days without an order)"
          id="settings-atRiskDays"
          required
          error={errors.atRiskDays?.message}
          description="Between 14 and 730 days."
        >
          {(props) => <Input {...props} inputMode="numeric" autoComplete="off" {...register("atRiskDays")} />}
        </Field>
      </Group>
      <div className="flex justify-end gap-3 pt-6">
        <Button
          type="button"
          variant="ghost"
          disabled={!isDirty || isSubmitting}
          onClick={() => form.reset(initial)}
        >
          Discard
        </Button>
        <Button type="submit" variant="primary" loading={isSubmitting} disabled={!isDirty}>
          Save settings
        </Button>
      </div>
    </form>
  );
}
