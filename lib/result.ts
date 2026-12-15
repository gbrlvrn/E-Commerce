/**
 * The shape every Server Action returns. Field errors map a form field name
 * to its messages so forms can show them inline.
 */
export type FieldErrors<TField extends string = string> = Partial<Record<TField, string[]>>;

export type Result<TData, TField extends string = string> =
  { ok: true; data: TData } | { ok: false; error: string; fieldErrors?: FieldErrors<TField> };

export function ok<TData>(data: TData): { ok: true; data: TData } {
  return { ok: true, data };
}

export function fail<TField extends string = string>(
  error: string,
  fieldErrors?: FieldErrors<TField>,
): { ok: false; error: string; fieldErrors?: FieldErrors<TField> } {
  return fieldErrors ? { ok: false, error, fieldErrors } : { ok: false, error };
}

/** Groups a Zod error's messages by top-level field, keeping only the fields a form shows. */
export function fieldErrorsFrom<TField extends string>(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
  fields: readonly TField[],
): FieldErrors<TField> {
  const errors: FieldErrors<TField> = {};
  for (const issue of issues) {
    const field = fields.find((candidate) => candidate === issue.path[0]);
    if (field) (errors[field] ??= []).push(issue.message);
  }
  return errors;
}

/**
 * Every Zod issue keyed by its full dotted path ("variants.2.sku"), for forms
 * with nested fields. Issues on the root object are dropped: send a message instead.
 */
export function pathErrorsFrom(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    if (issue.path.length === 0) continue;
    (errors[issue.path.map(String).join(".")] ??= []).push(issue.message);
  }
  return errors;
}
