"use client";

import { useId, useState } from "react";
import { Controller } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useZodForm } from "@/lib/forms";
import { addressSchema, formatPhone, phProvinces, shippingCountries } from "@/lib/validations/address";

import { saveAddress } from "../address-actions";
import type { SavedAddress } from "../limits";

const fields = [
  "label",
  "fullName",
  "phone",
  "line1",
  "line2",
  "city",
  "province",
  "postalCode",
  "country",
] as const;

/** Add or edit one address. Phone numbers are accepted in any common PH format and saved as +63. */
export function AddressForm({
  address,
  canUnsetDefault,
  onSaved,
  onCancel,
}: {
  address: SavedAddress | null;
  /** False for the current default: another address has to be chosen instead. */
  canUnsetDefault: boolean;
  onSaved: (addresses: SavedAddress[]) => void;
  onCancel: () => void;
}) {
  const provinces = useId();
  const defaultId = useId();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useZodForm(addressSchema, {
    defaultValues: {
      label: address?.label ?? "",
      fullName: address?.fullName ?? "",
      phone: address ? formatPhone(address.phone) : "",
      line1: address?.line1 ?? "",
      line2: address?.line2 ?? "",
      city: address?.city ?? "",
      province: address?.province ?? "",
      postalCode: address?.postalCode ?? "",
      country: "PH",
      isDefault: address?.isDefault ?? false,
    },
  });

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={handleSubmit(async (values) => {
        setServerError(null);
        const result = await saveAddress({ ...values, id: address?.id });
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

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Full name" required error={errors.fullName?.message}>
          {(props) => <Input {...props} autoComplete="shipping name" {...register("fullName")} />}
        </Field>
        <Field
          label="Phone"
          required
          error={errors.phone?.message}
          description="For the courier, like 0917 123 4567"
        >
          {(props) => (
            <Input {...props} type="tel" inputMode="tel" autoComplete="shipping tel" {...register("phone")} />
          )}
        </Field>
      </div>

      <Field
        label="Street address"
        required
        error={errors.line1?.message}
        description="House number, street, barangay"
      >
        {(props) => (
          <Input {...props} maxLength={100} autoComplete="shipping address-line1" {...register("line1")} />
        )}
      </Field>
      <Field label="Building, unit or floor" error={errors.line2?.message}>
        {(props) => (
          <Input {...props} maxLength={100} autoComplete="shipping address-line2" {...register("line2")} />
        )}
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="City or municipality" required error={errors.city?.message}>
          {(props) => <Input {...props} autoComplete="shipping address-level2" {...register("city")} />}
        </Field>
        <Field label="Province" required error={errors.province?.message}>
          {(props) => (
            <>
              <Input
                {...props}
                list={provinces}
                autoComplete="shipping address-level1"
                {...register("province")}
              />
              <datalist id={provinces}>
                {phProvinces.map((province) => (
                  <option key={province} value={province} />
                ))}
              </datalist>
            </>
          )}
        </Field>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Postal code" required error={errors.postalCode?.message}>
          {(props) => (
            <Input
              {...props}
              inputMode="numeric"
              maxLength={4}
              autoComplete="shipping postal-code"
              className="tabular"
              {...register("postalCode")}
            />
          )}
        </Field>
        <Field
          label="Country"
          required
          error={errors.country?.message}
          description="We ship within the Philippines"
        >
          {(props) => (
            <Controller
              control={control}
              name="country"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger {...props} ref={field.ref} onBlur={field.onBlur}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {shippingCountries.map((country) => (
                      <SelectItem key={country.code} value={country.code}>
                        {country.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </Field>
      </div>

      <Field label="Label" error={errors.label?.message} description="Optional, like Home or Studio">
        {(props) => <Input {...props} maxLength={30} {...register("label")} />}
      </Field>

      <Controller
        control={control}
        name="isDefault"
        render={({ field }) => (
          <div className="flex items-center gap-3">
            <Checkbox
              id={defaultId}
              checked={field.value === true}
              disabled={!canUnsetDefault}
              onCheckedChange={(value) => field.onChange(value === true)}
            />
            <Label htmlFor={defaultId}>
              {canUnsetDefault ? "Use as my default address" : "This is your default address"}
            </Label>
          </div>
        )}
      />

      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" loading={isSubmitting}>
          {address ? "Save changes" : "Save address"}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
