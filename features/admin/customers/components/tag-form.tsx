"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Result } from "@/lib/result";
import { SUGGESTED_TAGS, tagSchema } from "@/lib/validations/customer";

/** A tag field with suggestions from tags already in use. Validates before calling the server. */
export function TagForm({
  options,
  submitLabel,
  onSubmit,
  onDone,
  onCancel,
}: {
  options: string[];
  submitLabel: string;
  /** May return the tag as stored (an existing tag's spelling wins). */
  onSubmit: (tag: string) => Promise<Result<{ tag?: string }>>;
  onDone: (tag: string) => void;
  onCancel?: () => void;
}) {
  const listId = useId();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const suggestions = [...new Set([...SUGGESTED_TAGS, ...options])];

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const parsed = tagSchema.safeParse(String(new FormData(form).get("tag") ?? ""));
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Check the tag.");
          form.querySelector("input")?.focus();
          return;
        }
        setPending(true);
        const result = await onSubmit(parsed.data);
        setPending(false);
        if (!result.ok) {
          setError(result.fieldErrors?.tag?.[0] ?? result.error);
          return;
        }
        setError(null);
        form.reset();
        onDone(result.data.tag ?? parsed.data);
      }}
    >
      <Field label="Tag" error={error ?? undefined} description="Pick a suggestion or type a new tag.">
        {(props) => <Input {...props} name="tag" list={listId} autoComplete="off" maxLength={24} />}
      </Field>
      <datalist id={listId}>
        {suggestions.map((tag) => (
          <option key={tag} value={tag} />
        ))}
      </datalist>
      <div className="flex justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" variant="primary" size="sm" loading={pending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
