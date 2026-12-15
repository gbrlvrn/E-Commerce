"use client";

import { useRouter } from "next/navigation";
import { Controller, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useZodForm } from "@/lib/forms";
import { inviteSchema } from "@/lib/validations/settings";

import { inviteStaff } from "../actions";
import { ROLE_LABELS, STAFF_ROLES } from "../rules";

const ROLE_HELP = {
  STAFF: "Orders, products, inventory, customers, discounts and reviews.",
  ADMIN: "Everything staff can do, plus refunds, settings, the team and the audit log.",
} as const;

export function InviteForm() {
  const router = useRouter();
  const form = useZodForm(inviteSchema, { defaultValues: { email: "", role: "STAFF" } });
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = form;
  const role = useWatch({ control, name: "role" });

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(async () => {
        const result = await inviteStaff(getValues());
        if (!result.ok) {
          const message = result.fieldErrors?.email?.[0];
          if (message) setError("email", { message }, { shouldFocus: true });
          else toast.error(result.error);
          return;
        }
        toast.success(`Invitation sent to ${result.data.email}`);
        reset({ email: "", role: getValues("role") });
        router.refresh();
      })}
    >
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,12rem)]">
        <Field label="Email" id="invite-email" required error={errors.email?.message}>
          {(props) => <Input {...props} type="email" autoComplete="off" {...register("email")} />}
        </Field>
        <Controller
          control={control}
          name="role"
          render={({ field }) => (
            <Field label="Role" id="invite-role">
              {(props) => (
                <Select value={field.value} onValueChange={(value) => field.onChange(value)}>
                  <SelectTrigger {...props} ref={field.ref}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STAFF_ROLES.map((value) => (
                      <SelectItem key={value} value={value}>
                        {ROLE_LABELS[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
          )}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink-muted">{ROLE_HELP[role]}</p>
        <Button type="submit" variant="primary" loading={isSubmitting}>
          Send invitation
        </Button>
      </div>
    </form>
  );
}
