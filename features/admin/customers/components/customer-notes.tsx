"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import { Controller } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { orderDateTime } from "@/features/account/format";
import { applyErrors, useZodForm } from "@/lib/forms";
import { customerNoteSchema } from "@/lib/validations/customer";

import { addCustomerNote, deleteCustomerNote } from "../actions";
import type { CustomerNote } from "../queries";
import { type Mentionable, MentionTextarea } from "./mention-textarea";

const noteFormSchema = customerNoteSchema.pick({ body: true });

/** Splits a note so @mentions of the people it actually mentions stand out. */
function NoteBody({ body, names }: { body: string; names: string[] }) {
  if (names.length === 0) return <>{body}</>;
  const escaped = names
    .sort((a, b) => b.length - a.length)
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = body.split(new RegExp(`(@(?:${escaped.join("|")}))`, "gi"));
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <strong key={index} className="font-medium text-accent">
            {part}
          </strong>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}

export function CustomerNotes({
  customerId,
  notes,
  staff,
  currentUserId,
  isAdmin,
  canWrite,
}: {
  customerId: string;
  notes: CustomerNote[];
  staff: Mentionable[];
  currentUserId: string;
  isAdmin: boolean;
  canWrite: boolean;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useZodForm(noteFormSchema, { defaultValues: { body: "" } });
  const staffNames = new Map(staff.map((member) => [member.id, member.name]));

  return (
    <div className="flex flex-col gap-6">
      {canWrite ? (
        <form
          noValidate
          className="flex flex-col gap-3"
          onSubmit={handleSubmit(async (values) => {
            setServerError(null);
            const result = await addCustomerNote({ customerId, ...values });
            if (!result.ok) {
              if (!applyErrors(["body"] as const, result.fieldErrors, setError)) setServerError(result.error);
              return;
            }
            reset({ body: "" });
            const { mentioned } = result.data;
            toast.success(
              mentioned.length > 0 ? `Note added. Emailed ${mentioned.join(", ")}.` : "Note added",
            );
            router.refresh();
          })}
        >
          {serverError ? <FormAlert>{serverError}</FormAlert> : null}
          <Controller
            control={control}
            name="body"
            render={({ field }) => (
              <Field
                label="Add an internal note"
                error={errors.body?.message}
                description="Type @ to mention a teammate; they get an email. Customers never see notes."
              >
                {(props) => (
                  <MentionTextarea
                    {...props}
                    rows={3}
                    staff={staff}
                    ref={field.ref}
                    name={field.name}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                  />
                )}
              </Field>
            )}
          />
          <Button type="submit" variant="secondary" size="sm" loading={isSubmitting} className="self-end">
            Add note
          </Button>
        </form>
      ) : null}

      {notes.length === 0 ? (
        <p className="text-sm text-ink-muted">No notes yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {notes.map((note) => {
            const names = note.mentions.flatMap((id) => staffNames.get(id) ?? []);
            const canDelete = canWrite && (note.authorId === currentUserId || isAdmin);
            return (
              <li key={note.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs text-ink-muted">
                    {note.authorName ?? "Former staff"} · {orderDateTime.format(note.createdAt)}
                  </p>
                  {canDelete ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={deleting === note.id}
                      aria-label={`Delete the note from ${orderDateTime.format(note.createdAt)}`}
                      onClick={async () => {
                        setDeleting(note.id);
                        const result = await deleteCustomerNote({ noteId: note.id });
                        setDeleting(null);
                        if (!result.ok) {
                          toast.error(result.error);
                          return;
                        }
                        toast.success("Note deleted");
                        router.refresh();
                      }}
                    >
                      <Trash2 aria-hidden="true" size={14} strokeWidth={1.5} />
                    </Button>
                  ) : null}
                </div>
                <p className="text-sm whitespace-pre-wrap">
                  <NoteBody body={note.body} names={names} />
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
