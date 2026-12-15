"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { OrderStatus } from "@/components/ui/badge";
import { applyErrors, useZodForm } from "@/lib/forms";
import { formatMoney } from "@/lib/money";
import { refundSchema, trackingSchema } from "@/lib/validations/order";

import { changeOrderStatus, refundOrder } from "../actions";
import { CARRIERS, canRefund, nextStatuses, transitionCopy } from "../workflow";

interface OrderActionsProps {
  number: string;
  status: OrderStatus;
  totalCents: number;
  canUpdate: boolean;
  canRefundOrders: boolean;
}

/** The workflow buttons for one order: the next step, cancel (unpaid only) and refund (admin only). */
export function OrderActions({ number, status, totalCents, canUpdate, canRefundOrders }: OrderActionsProps) {
  const next = nextStatuses(status);
  const forward = next.find((to) => to !== "CANCELLED");
  return (
    <>
      {canRefundOrders && canRefund(status) ? (
        <RefundDialog number={number} status={status} totalCents={totalCents} />
      ) : null}
      {canUpdate && next.includes("CANCELLED") ? <CancelDialog number={number} /> : null}
      {canUpdate && forward === "SHIPPED" ? <ShipDialog number={number} /> : null}
      {canUpdate && forward && forward !== "SHIPPED" ? <AdvanceButton number={number} to={forward} /> : null}
    </>
  );
}

function AdvanceButton({ number, to }: { number: string; to: OrderStatus }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="primary"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await changeOrderStatus({ number, to });
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success(`${number}: ${transitionCopy[to].customerMessage.toLowerCase()}`);
          router.refresh();
        })
      }
    >
      {transitionCopy[to].action}
    </Button>
  );
}

function ShipDialog({ number }: { number: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useZodForm(trackingSchema, { defaultValues: { carrier: undefined, trackingNumber: "" } });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="primary">{transitionCopy.SHIPPED.action}</Button>
      </DialogTrigger>
      <DialogContent>
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={handleSubmit(async (values) => {
            setServerError(null);
            const result = await changeOrderStatus({ number, to: "SHIPPED", ...values });
            if (!result.ok) {
              if (!applyErrors(["carrier", "trackingNumber"] as const, result.fieldErrors, setError)) {
                setServerError(result.error);
              }
              return;
            }
            setOpen(false);
            toast.success(`${number} shipped. The customer has been emailed the tracking number.`);
            router.refresh();
          })}
        >
          <DialogHeader>
            <DialogTitle>Ship {number}</DialogTitle>
            <DialogDescription>
              The customer gets an email with the carrier and tracking number, and both appear on their order
              page.
            </DialogDescription>
          </DialogHeader>
          {serverError ? <FormAlert>{serverError}</FormAlert> : null}
          <Field label="Carrier" required error={errors.carrier?.message}>
            {(props) => (
              <Controller
                control={control}
                name="carrier"
                render={({ field }) => (
                  <Select
                    value={field.value ?? ""}
                    onValueChange={(value) => {
                      field.onChange(value);
                      // Picking an option never blurs the trigger: validate now so a stale error clears.
                      field.onBlur();
                    }}
                  >
                    <SelectTrigger {...props} ref={field.ref} onBlur={field.onBlur}>
                      <SelectValue placeholder="Choose a carrier" />
                    </SelectTrigger>
                    <SelectContent>
                      {CARRIERS.map((carrier) => (
                        <SelectItem key={carrier} value={carrier}>
                          {carrier}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            )}
          </Field>
          <Field label="Tracking number" required error={errors.trackingNumber?.message}>
            {(props) => (
              <Input
                {...props}
                autoComplete="off"
                spellCheck={false}
                className="font-mono uppercase"
                {...register("trackingNumber")}
              />
            )}
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={isSubmitting}>
              Mark shipped and email customer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CancelDialog({ number }: { number: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [restock, setRestock] = useState(true);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">Cancel order</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel {number}?</DialogTitle>
          <DialogDescription>
            This order hasn’t been paid. Cancelling it can’t be undone, and the customer sees it as cancelled.
          </DialogDescription>
        </DialogHeader>
        {error ? <FormAlert>{error}</FormAlert> : null}
        <div className="flex items-start gap-3">
          <Checkbox
            id="cancel-restock"
            checked={restock}
            onCheckedChange={(checked) => setRestock(checked === true)}
          />
          <Label htmlFor="cancel-restock" className="font-normal">
            Put the items back in stock
          </Label>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Keep order
          </Button>
          <Button
            variant="danger"
            loading={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await changeOrderStatus({ number, to: "CANCELLED", restock });
                if (!result.ok) {
                  setError(result.error);
                  return;
                }
                setOpen(false);
                toast.success(`${number} cancelled`);
                router.refresh();
              })
            }
          >
            Cancel order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const refundFormSchema = refundSchema.pick({ reason: true, restock: true });

function RefundDialog({
  number,
  status,
  totalCents,
}: {
  number: string;
  status: OrderStatus;
  totalCents: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  // Items still in the studio go back on the shelf by default; shipped ones are with the customer.
  const inStudio = status === "PAID" || status === "FULFILLED";
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useZodForm(refundFormSchema, { defaultValues: { reason: "", restock: inStudio } });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">Refund</Button>
      </DialogTrigger>
      <DialogContent>
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={handleSubmit(async (values) => {
            setServerError(null);
            const result = await refundOrder({ number, ...values });
            if (!result.ok) {
              if (!applyErrors(["reason"] as const, result.fieldErrors, setError))
                setServerError(result.error);
              return;
            }
            setOpen(false);
            toast.success(`${number} refunded ${formatMoney(totalCents)}`);
            router.refresh();
          })}
        >
          <DialogHeader>
            <DialogTitle>
              Refund {formatMoney(totalCents)} for {number}?
            </DialogTitle>
            <DialogDescription>
              The full amount goes back to the customer’s card through Stripe. This can’t be undone here.
            </DialogDescription>
          </DialogHeader>
          {serverError ? <FormAlert>{serverError}</FormAlert> : null}
          <Field label="Reason" required error={errors.reason?.message} description="Only staff see this.">
            {(props) => <Textarea {...props} rows={3} {...register("reason")} />}
          </Field>
          <Controller
            control={control}
            name="restock"
            render={({ field }) => (
              <div className="flex items-start gap-3">
                <Checkbox
                  id="refund-restock"
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                />
                <Label htmlFor="refund-restock" className="font-normal">
                  Put the items back in stock
                  <span className="block text-sm text-ink-muted">
                    {inStudio ? "They haven’t left the studio." : "Only if they’ve come back to the studio."}
                  </span>
                </Label>
              </div>
            )}
          />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Don’t refund
            </Button>
            <Button type="submit" variant="danger" loading={isSubmitting}>
              Refund {formatMoney(totalCents)}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
