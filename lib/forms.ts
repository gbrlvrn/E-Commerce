"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type FieldValues, type UseFormProps, type UseFormReset } from "react-hook-form";
import type { z } from "zod";

/**
 * React Hook Form preconfigured for the validation rules in the spec:
 * validate on blur, then on every change once a field has an error, and move
 * focus to the first invalid field on submit.
 *
 * `reset` always keeps the registered field refs. By default RHF forgets them
 * and waits for each `register()` ref callback to run again, but React Compiler
 * memoizes those callbacks, so after a plain reset the inputs stop updating the
 * form (typing is ignored) and new values never reach the DOM.
 */
export function useZodForm<TSchema extends z.ZodType<FieldValues, FieldValues>>(
  schema: TSchema,
  options?: Omit<UseFormProps<z.input<TSchema>, unknown, z.output<TSchema>>, "resolver">,
) {
  // RHF returns the same mutable object every render; compiling this hook would cache the spread below.
  "use no memo";
  const form = useForm<z.input<TSchema>, unknown, z.output<TSchema>>({
    resolver: zodResolver(schema),
    mode: "onBlur",
    reValidateMode: "onChange",
    shouldFocusError: true,
    ...options,
  });
  const reset: UseFormReset<z.input<TSchema>> = (values, keepStateOptions) =>
    form.reset(values, { keepFieldsRef: true, ...keepStateOptions });
  return { ...form, reset };
}

/** Applies a Server Action's field errors to the form, focusing the first one. */
export function applyErrors<TField extends string>(
  fields: readonly TField[],
  fieldErrors: Partial<Record<TField, string[]>> | undefined,
  setError: (field: TField, error: { message: string }, options: { shouldFocus: boolean }) => void,
): boolean {
  let focused = false;
  for (const field of fields) {
    const message = fieldErrors?.[field]?.[0];
    if (!message) continue;
    setError(field, { message }, { shouldFocus: !focused });
    focused = true;
  }
  return focused;
}
