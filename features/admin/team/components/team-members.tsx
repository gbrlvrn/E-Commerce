"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { orderDate } from "@/features/account/format";

import { changeStaffRole, removeFromTeam, resendInvite, revokeInvite } from "../actions";
import type { PendingInvite, TeamMember } from "../queries";
import { ROLE_LABELS, STAFF_ROLES, type StaffRole } from "../rules";

export function TeamMembers({ members, currentUserId }: { members: TeamMember[]; currentUserId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [removing, setRemoving] = useState<TeamMember | null>(null);
  const adminCount = members.filter((member) => member.role === "ADMIN").length;

  const changeRole = (member: TeamMember, role: StaffRole) =>
    startTransition(async () => {
      const result = await changeStaffRole({ userId: member.id, role });
      if (!result.ok) {
        toast.error(result.error);
        router.refresh();
        return;
      }
      toast.success(`${result.data.name} is now ${ROLE_LABELS[role].toLowerCase()}`);
      router.refresh();
    });

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] text-sm">
          <caption className="sr-only">Team members</caption>
          <thead className="text-left text-xs text-ink-muted">
            <tr>
              <th scope="col" className="pb-2 font-medium">
                Name
              </th>
              <th scope="col" className="pb-2 font-medium">
                Role
              </th>
              <th scope="col" className="pb-2 font-medium">
                Last seen
              </th>
              <th scope="col" className="pb-2">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => {
              const self = member.id === currentUserId;
              const lastAdmin = member.role === "ADMIN" && adminCount <= 1;
              const locked = self || lastAdmin;
              return (
                <tr key={member.id} className="border-t border-border align-middle">
                  <td className="py-3 pr-4">
                    <p className="font-medium">
                      {member.name}
                      {self ? <span className="ml-2 text-xs font-normal text-ink-muted">(you)</span> : null}
                    </p>
                    <p className="break-all text-ink-muted">{member.email}</p>
                  </td>
                  <td className="py-3 pr-4">
                    {locked ? (
                      <div className="flex flex-col items-start gap-1">
                        <Badge tone={member.role === "ADMIN" ? "accent" : "neutral"}>
                          {ROLE_LABELS[member.role]}
                        </Badge>
                        <span className="text-xs text-ink-muted">
                          {self ? "Another admin can change this." : "The only admin."}
                        </span>
                      </div>
                    ) : (
                      <Select
                        value={member.role}
                        disabled={pending}
                        onValueChange={(value) => {
                          const role = STAFF_ROLES.find((candidate) => candidate === value);
                          if (role && role !== member.role) changeRole(member, role);
                        }}
                      >
                        <SelectTrigger className="w-[8rem]" aria-label={`Role for ${member.name}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STAFF_ROLES.map((value) => (
                            <SelectItem key={value} value={value}>
                              {ROLE_LABELS[value]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap text-ink-muted">
                    {member.lastSeenAt ? orderDate.format(member.lastSeenAt) : "Never"}
                  </td>
                  <td className="py-3 text-right">
                    {locked ? null : (
                      <Button size="sm" variant="ghost" onClick={() => setRemoving(member)}>
                        Remove<span className="sr-only"> {member.name}</span>
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Dialog open={removing !== null} onOpenChange={(open) => (open ? null : setRemoving(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove {removing?.name} from the team?</DialogTitle>
            <DialogDescription>
              They lose admin access on their next page load. Their account stays, as a customer account.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRemoving(null)}>
              Keep them
            </Button>
            <Button
              variant="danger"
              loading={pending}
              onClick={() =>
                startTransition(async () => {
                  if (!removing) return;
                  const result = await removeFromTeam({ userId: removing.id });
                  setRemoving(null);
                  if (!result.ok) {
                    toast.error(result.error);
                    return;
                  }
                  toast.success(`${result.data.name} was removed from the team`);
                  router.refresh();
                })
              }
            >
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function PendingInvites({ invites }: { invites: PendingInvite[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (invites.length === 0) return <p className="text-sm text-ink-muted">No invitations are waiting.</p>;

  const run = (action: () => Promise<{ ok: boolean; error?: string }>, success: string) =>
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error ?? "Something went wrong.");
        return;
      }
      toast.success(success);
      router.refresh();
    });

  return (
    <ul className="flex flex-col">
      {invites.map((invite) => (
        <li
          key={invite.id}
          className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0"
        >
          <div className="min-w-0">
            <p className="font-medium break-all">{invite.email}</p>
            <p className="text-sm text-ink-muted">
              {ROLE_LABELS[invite.role]}
              {invite.invitedBy ? `, invited by ${invite.invitedBy}` : ""}.{" "}
              {invite.state === "expired" ? (
                <Badge tone="warning">Expired {orderDate.format(invite.expiresAt)}</Badge>
              ) : (
                `Link works until ${orderDate.format(invite.expiresAt)}.`
              )}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={pending}
              onClick={() =>
                run(() => resendInvite({ id: invite.id }), `Invitation resent to ${invite.email}`)
              }
            >
              Resend<span className="sr-only"> invitation to {invite.email}</span>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() =>
                run(() => revokeInvite({ id: invite.id }), `Invitation to ${invite.email} revoked`)
              }
            >
              Revoke<span className="sr-only"> invitation to {invite.email}</span>
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
