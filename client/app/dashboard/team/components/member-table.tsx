"use client";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FarmMember, FarmMemberRole } from "@/types/farm-members";
import { MemberRow, MemberAction } from "./member-row";

interface Props {
  members: FarmMember[];
  loading: boolean;
  viewerUserId: string;
  viewerRole: FarmMemberRole;
  onAction: (action: MemberAction, member: FarmMember) => void;
}

export function MemberTable({
  members,
  loading,
  viewerUserId,
  viewerRole,
  onAction,
}: Props) {
  if (loading) {
    return (
      <Card className="p-4">
        <Skeleton className="h-6 w-full" />
        <Skeleton className="mt-3 h-6 w-full" />
        <Skeleton className="mt-3 h-6 w-full" />
      </Card>
    );
  }

  if (members.length === 0) {
    return (
      <Card className="py-16 text-center">
        <p className="text-sm font-medium text-foreground">No members yet</p>
        <p className="mt-1 text-xs text-foreground-muted">
          Invite someone to start building your team.
        </p>
      </Card>
    );
  }

  return (
    <>
      {/* ── Desktop table ──────────────────────────────────────── */}
      <Card className="hidden overflow-hidden md:block">
        <table className="w-full text-sm">
          <thead className="bg-background-subtle text-left text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
            <tr>
              <th className="px-4 py-2.5">Member</th>
              <th className="px-4 py-2.5">Role</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="hidden px-4 py-2.5 md:table-cell">Joined</th>
              <th className="w-12 px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <MemberRow
                key={m.id}
                member={m}
                viewerUserId={viewerUserId}
                viewerRole={viewerRole}
                onAction={onAction}
              />
            ))}
          </tbody>
        </table>
      </Card>

      {/* ── Mobile cards ───────────────────────────────────────── */}
      <div className="space-y-2 md:hidden">
        {members.map((m) => (
          <MemberMobileCard
            key={m.id}
            member={m}
            viewerUserId={viewerUserId}
            viewerRole={viewerRole}
            onAction={onAction}
          />
        ))}
      </div>
    </>
  );
}

// ── Mobile card (reuses the row logic, different layout) ──────────────────
import {
  avatarColor,
  formatJoinedAt,
  initials,
  roleVisual,
  statusVisual,
} from "@/utils/farm-members.utils";
import { Badge } from "@/components/ui/badge";
import { MemberActionsMenu } from "./member-actions-menu";

function MemberMobileCard({
  member,
  viewerUserId,
  viewerRole,
  onAction,
}: {
  member: FarmMember;
  viewerUserId: string;
  viewerRole: FarmMemberRole;
  onAction: (action: MemberAction, member: FarmMember) => void;
}) {
  const role = roleVisual(member.role);
  const status = statusVisual(member.status, member.joinedAt);
  const isSelf = member.userId === viewerUserId;

  return (
    <Card className="p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${avatarColor(
              member.userId,
            )} ${role.avatarRing}`}
          >
            {initials(member.user.fullName)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {member.user.fullName}
              {isSelf && (
                <span className="ml-1.5 text-xs text-foreground-subtle">
                  (you)
                </span>
              )}
            </p>
            <p className="truncate text-xs text-foreground-subtle">
              {member.user.phoneNumber}
            </p>
          </div>
        </div>
        <MemberActionsMenu
          member={member}
          viewerUserId={viewerUserId}
          viewerRole={viewerRole}
          onAction={onAction}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <Badge variant="outline" className={`rounded-full ${role.badgeClass}`}>
          {member.role === FarmMemberRole.OWNER
            ? "Owner"
            : member.role === FarmMemberRole.MANAGER
              ? "Manager"
              : "Worker"}
        </Badge>
        <Badge
          variant="outline"
          className={`rounded-full ${status.className}`}
        >
          {status.label}
        </Badge>
        <span className="ml-auto text-[11px] text-foreground-subtle">
          {formatJoinedAt(member.joinedAt)}
        </span>
      </div>
    </Card>
  );
}