"use client";

import { MapPin, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { formatPhone } from "@/lib/validations/address";

import { deleteAddress, setDefaultAddress } from "../address-actions";
import { MAX_ADDRESSES, type SavedAddress } from "../limits";
import { AddressForm } from "./address-form";

type Editing = { mode: "new" } | { mode: "edit"; address: SavedAddress } | null;

export function AddressBook({ initial }: { initial: SavedAddress[] }) {
  const [list, setList] = useState(initial);
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<SavedAddress | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (
    id: string,
    action: () => Promise<{ ok: true; data: SavedAddress[] } | { ok: false; error: string }>,
    done: string,
  ) => {
    setBusyId(id);
    startTransition(async () => {
      const result = await action();
      setBusyId(null);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setList(result.data);
      setDeleting(null);
      toast.success(done);
    });
  };

  const full = list.length >= MAX_ADDRESSES;
  const addButton = (
    <Button variant="primary" onClick={() => setEditing({ mode: "new" })} disabled={full}>
      <Plus aria-hidden="true" size={16} strokeWidth={1.5} />
      Add an address
    </Button>
  );

  return (
    <div className="flex flex-col gap-6">
      {list.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No saved addresses"
          description="Save where you’d like things sent and checkout fills it in for you."
          className="rounded-md border border-border"
        >
          {addButton}
        </EmptyState>
      ) : (
        <>
          <ul className="grid gap-4 md:grid-cols-2">
            {list.map((address) => (
              <li
                key={address.id}
                className="flex flex-col gap-4 rounded-md border border-border bg-surface p-6 data-[default=true]:border-border-strong"
                data-default={address.isDefault}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{address.label ?? address.fullName}</p>
                  {address.isDefault ? <Badge tone="neutral">Default</Badge> : null}
                </div>
                <address className="text-sm text-ink-muted not-italic">
                  {address.label ? (
                    <>
                      {address.fullName}
                      <br />
                    </>
                  ) : null}
                  {address.line1}
                  {address.line2 ? (
                    <>
                      <br />
                      {address.line2}
                    </>
                  ) : null}
                  <br />
                  {address.city}, {address.province} {address.postalCode}
                  <br />
                  Philippines
                  <br />
                  <span className="tabular">{formatPhone(address.phone)}</span>
                </address>
                <div className="mt-auto flex flex-wrap gap-x-4 gap-y-2">
                  <Button variant="link" onClick={() => setEditing({ mode: "edit", address })}>
                    Edit<span className="sr-only"> {address.label ?? address.line1}</span>
                  </Button>
                  {!address.isDefault ? (
                    <Button
                      variant="link"
                      loading={pending && busyId === address.id}
                      onClick={() =>
                        run(address.id, () => setDefaultAddress(address.id), "Default address updated")
                      }
                    >
                      Set as default<span className="sr-only"> for {address.label ?? address.line1}</span>
                    </Button>
                  ) : null}
                  <Button variant="link" className="text-danger" onClick={() => setDeleting(address)}>
                    Delete<span className="sr-only"> {address.label ?? address.line1}</span>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-4">
            {addButton}
            {full ? (
              <p className="text-sm text-ink-muted">
                You’ve saved the maximum of {MAX_ADDRESSES}. Delete one to add another.
              </p>
            ) : null}
          </div>
        </>
      )}

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing?.mode === "edit" ? "Edit address" : "Add an address"}</DialogTitle>
            <DialogDescription>Fields marked * are required.</DialogDescription>
          </DialogHeader>
          {editing ? (
            <AddressForm
              key={editing.mode === "edit" ? editing.address.id : "new"}
              address={editing.mode === "edit" ? editing.address : null}
              canUnsetDefault={!(editing.mode === "edit" && editing.address.isDefault)}
              onCancel={() => setEditing(null)}
              onSaved={(next) => {
                setList(next);
                toast.success(editing.mode === "edit" ? "Address updated" : "Address saved");
                setEditing(null);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this address?</DialogTitle>
            <DialogDescription>
              {deleting ? `${deleting.line1}, ${deleting.city}. ` : ""}
              Orders already sent here keep their address.
              {deleting?.isDefault && list.length > 1
                ? " Your oldest other address becomes the default."
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">Keep it</Button>
            </DialogClose>
            <Button
              variant="danger"
              loading={pending && busyId === deleting?.id}
              onClick={() =>
                deleting && run(deleting.id, () => deleteAddress(deleting.id), "Address deleted")
              }
            >
              Delete address
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
