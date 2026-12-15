"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { Textarea } from "@/components/ui/input";
import { applyErrors, useZodForm } from "@/lib/forms";
import { orderNoteSchema } from "@/lib/validations/order";

import { addOrderNote } from "../actions";

const noteFormSchema = orderNoteSchema.pick({ body: true });

/** Internal notes on the order timeline. Customers never see these. */
export function OrderNoteForm({ number }: { number: string }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useZodForm(noteFormSchema, { defaultValues: { body: "" } });

  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={handleSubmit(async (values) => {
        setServerError(null);
        const result = await addOrderNote({ number, ...values });
        if (!result.ok) {
          if (!applyErrors(["body"] as const, result.fieldErrors, setError)) setServerError(result.error);
          return;
        }
        reset({ body: "" });
        toast.success("Note added");
        router.refresh();
      })}
    >
      {serverError ? <FormAlert>{serverError}</FormAlert> : null}
      <Field label="Add an internal note" error={errors.body?.message} description="Only staff see notes.">
        {(props) => <Textarea {...props} rows={3} {...register("body")} />}
      </Field>
      <Button type="submit" variant="secondary" size="sm" loading={isSubmitting} className="self-end">
        Add note
      </Button>
    </form>
  );
}
