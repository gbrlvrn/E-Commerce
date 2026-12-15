import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";

import { AdminCard } from "@/components/admin/admin-card";
import { AdminPageHeader } from "@/components/layout/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePermission } from "@/features/admin/guard";
import { InviteForm } from "@/features/admin/team/components/invite-form";
import { PendingInvites, TeamMembers } from "@/features/admin/team/components/team-members";
import { getTeam } from "@/features/admin/team/queries";
import { INVITE_TTL_DAYS } from "@/features/admin/team/rules";

export const metadata: Metadata = { title: "Team" };

export default function TeamPage() {
  return (
    <>
      <AdminPageHeader
        title="Team"
        description={`Invite people by email. The link works for ${INVITE_TTL_DAYS} days, and only for the invited address.`}
      />
      <Suspense fallback={<Skeleton className="h-[32rem]" />}>
        <Team />
      </Suspense>
    </>
  );
}

async function Team() {
  const user = await requirePermission("team:manage");
  await io();
  const { members, invites } = await getTeam(new Date());
  return (
    <div className="flex flex-col gap-6">
      <AdminCard title="Invite someone">
        <InviteForm />
      </AdminCard>
      <AdminCard title={`Waiting invitations (${invites.length})`}>
        <PendingInvites invites={invites} />
      </AdminCard>
      <AdminCard title={`Members (${members.length})`}>
        <TeamMembers members={members} currentUserId={user.id} />
      </AdminCard>
    </div>
  );
}
