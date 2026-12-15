"use client";

import { useId, useState } from "react";
import { Controller, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Textarea } from "@/components/ui/input";
import { useZodForm } from "@/lib/forms";
import { reviewSchema } from "@/lib/validations/review";

import { submitReview } from "../actions";
import type { ExistingReview } from "../eligibility";
import { StarInput } from "./star-input";

const fields = ["rating", "title", "body"] as const;
const BODY_MAX = 2000;

export function ReviewForm({
  productId,
  existing,
  onSaved,
  onCancel,
}: {
  productId: string;
  existing: ExistingReview | null;
  onSaved: (review: ExistingReview) => void;
  onCancel?: () => void;
}) {
  const ratingLabel = useId();
  const ratingError = useId();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useZodForm(reviewSchema, {
    defaultValues: {
      productId,
      rating: existing?.rating,
      title: existing?.title ?? "",
      body: existing?.body ?? "",
    },
  });
  const body = useWatch({ control, name: "body" }) ?? "";

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={handleSubmit(async (values) => {
        setServerError(null);
        const result = await submitReview(values);
        if (result.ok) {
          onSaved(result.data);
          return;
        }
        let focused = false;
        for (const field of fields) {
          const message = result.fieldErrors?.[field]?.[0];
          if (!message) continue;
          setError(field, { message }, { shouldFocus: !focused });
          focused = true;
        }
        if (!focused) setServerError(result.error);
      })}
    >
      {serverError ? <FormAlert>{serverError}</FormAlert> : null}

      <div className="flex flex-col gap-2">
        <span id={ratingLabel} className="text-sm font-medium text-ink">
          Your rating
          <span className="text-ink-muted" aria-hidden="true">
            {" "}
            *
          </span>
        </span>
        <Controller
          control={control}
          name="rating"
          render={({ field }) => (
            <StarInput
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              inputRef={field.ref}
              labelledBy={ratingLabel}
              invalid={Boolean(errors.rating)}
              describedBy={errors.rating ? ratingError : undefined}
            />
          )}
        />
        {errors.rating?.message ? <FieldError id={ratingError}>{errors.rating.message}</FieldError> : null}
      </div>

      <Field label="Title" required error={errors.title?.message} description="3 to 80 characters">
        {(props) => <Input {...props} maxLength={80} {...register("title")} />}
      </Field>

      <Field
        label="Review"
        required
        error={errors.body?.message}
        description={
          <span className="tabular">
            {body.trim().length} / {BODY_MAX}. What did you use it for, and how does it feel day to day?
          </span>
        }
      >
        {(props) => <Textarea {...props} rows={6} maxLength={BODY_MAX} {...register("body")} />}
      </Field>

      <p className="text-sm text-ink-muted">
        Reviews are checked by the studio before they appear, usually within two working days.
      </p>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" loading={isSubmitting}>
          {existing ? "Save changes" : "Submit review"}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
