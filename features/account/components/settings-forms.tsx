"use client";

import { useState } from "react";
import { useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { PasswordInput, PasswordStrengthMeter } from "@/components/ui/password-input";
import { applyErrors, useZodForm } from "@/lib/forms";
import { changePasswordFormSchema, deleteAccountSchema, profileSchema } from "@/lib/validations/auth";

import { changePassword, deleteAccount, updateProfile } from "../settings-actions";

export function ProfileForm({ name, locked }: { name: string; locked: boolean }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useZodForm(profileSchema, { defaultValues: { name } });

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={handleSubmit(async (values) => {
        setServerError(null);
        const result = await updateProfile(values);
        if (result.ok) {
          reset({ name: result.data.name });
          toast.success("Name saved");
          return;
        }
        if (!applyErrors(["name"], result.fieldErrors, setError)) setServerError(result.error);
      })}
    >
      {serverError ? <FormAlert>{serverError}</FormAlert> : null}
      <Field
        label="Name"
        required
        error={errors.name?.message}
        description="Shown on your orders and reviews"
      >
        {(props) => <Input {...props} autoComplete="name" disabled={locked} {...register("name")} />}
      </Field>
      <Button
        type="submit"
        variant="primary"
        loading={isSubmitting}
        disabled={locked || !isDirty}
        className="self-start"
      >
        Save name
      </Button>
    </form>
  );
}

export function PasswordForm({ locked }: { locked: boolean }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useZodForm(changePasswordFormSchema, {
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });
  const newPassword = useWatch({ control, name: "newPassword" });

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={handleSubmit(async ({ currentPassword, newPassword: next }) => {
        setServerError(null);
        const result = await changePassword({ currentPassword, newPassword: next });
        if (result.ok) {
          reset();
          toast.success("Password changed", { description: "You’ve been signed out on your other devices." });
          return;
        }
        if (!applyErrors(["currentPassword", "newPassword"], result.fieldErrors, setError)) {
          setServerError(result.error);
        }
      })}
    >
      {serverError ? <FormAlert>{serverError}</FormAlert> : null}
      <Field label="Current password" required error={errors.currentPassword?.message}>
        {(props) => (
          <PasswordInput
            {...props}
            autoComplete="current-password"
            disabled={locked}
            {...register("currentPassword")}
          />
        )}
      </Field>
      <Field
        label="New password"
        required
        error={errors.newPassword?.message}
        description="At least 8 characters, with a letter and a number."
      >
        {(props) => (
          <div className="flex flex-col gap-2">
            <PasswordInput
              {...props}
              autoComplete="new-password"
              disabled={locked}
              {...register("newPassword")}
            />
            <PasswordStrengthMeter password={newPassword} />
          </div>
        )}
      </Field>
      <Field label="Confirm new password" required error={errors.confirmPassword?.message}>
        {(props) => (
          <PasswordInput
            {...props}
            autoComplete="new-password"
            disabled={locked}
            {...register("confirmPassword")}
          />
        )}
      </Field>
      <Button type="submit" variant="primary" loading={isSubmitting} disabled={locked} className="self-start">
        Change password
      </Button>
    </form>
  );
}

export function DeleteAccount({ email, needsPassword }: { email: string; needsPassword: boolean }) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useZodForm(deleteAccountSchema, { defaultValues: { confirmEmail: "", password: "" } });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          reset();
          setServerError(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="secondary" className="self-start text-danger">
          Delete my account
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete your account?</DialogTitle>
          <DialogDescription>
            This can’t be undone. Your addresses, wishlist, cart and reviews are deleted and you’re signed
            out. Orders you’ve placed stay with the studio for our records, without a link to you.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={handleSubmit(async (values) => {
            setServerError(null);
            const result = await deleteAccount(values);
            if (result.ok) {
              setLeaving(true);
              // Deliberately a full load, not router.push: the cart and wishlist stores and the
              // persistent layout still hold the deleted account's state, and only a reload clears them.
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- see above
              window.location.assign("/?account=deleted");
              return;
            }
            if (!applyErrors(["confirmEmail", "password"], result.fieldErrors, setError)) {
              setServerError(result.error);
            }
          })}
        >
          {serverError ? <FormAlert>{serverError}</FormAlert> : null}
          <Field
            label={
              <>
                Type <span className="break-all">{email}</span> to confirm
              </>
            }
            required
            error={errors.confirmEmail?.message}
          >
            {(props) => (
              <Input
                {...props}
                type="email"
                autoComplete="off"
                spellCheck={false}
                {...register("confirmEmail")}
              />
            )}
          </Field>
          {needsPassword ? (
            <Field label="Password" required error={errors.password?.message}>
              {(props) => (
                <PasswordInput {...props} autoComplete="current-password" {...register("password")} />
              )}
            </Field>
          ) : null}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">Keep my account</Button>
            </DialogClose>
            <Button type="submit" variant="danger" loading={isSubmitting || leaving}>
              Delete my account
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
