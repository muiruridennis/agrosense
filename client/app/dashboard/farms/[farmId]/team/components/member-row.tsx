"use client";

import { Badge } from "@/components/ui/badge";
import { FarmMember, FarmMemberRole } from "@/types/farm-members";
import {
  avatarColor,
  formatJoinedAt,
  initials,
  roleVisual,
  statusVisual,
} from "@/utils/farm-members.utils";
import { MemberActionsMenu } from "./member-actions-menu";

interface Props {
  member: FarmMember;
  viewerUserId: string;
  viewerRole: FarmMemberRole;
  onAction: (action: MemberAction, member: FarmMember) => void;
}

export type MemberAction =
  | "change-role"
  | "remove"
  | "send-code"
  | "show-code"
  | "transfer-ownership";

export function MemberRow({
  member,
  viewerUserId,
  viewerRole,
  onAction,
}: Props) {
  const role = roleVisual(member.role);
  const status = statusVisual(member.status, member.joinedAt);
  const isSelf = member.userId === viewerUserId;

  return (
    <tr className="group border-b border-border last:border-0 hover:bg-accent-subtle/40">
      {/* Member */}
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${avatarColor(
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
      </td>

      {/* Role */}
      <td className="px-4 py-3">
        <Badge variant="outline" className={`rounded-full ${role.badgeClass}`}>
          {member.role === FarmMemberRole.OWNER
            ? "Owner"
            : member.role === FarmMemberRole.MANAGER
              ? "Manager"
              : "Worker"}
        </Badge>
      </td>

      {/* Status */}
      <td className="px-4 py-3">
        <div className="flex flex-col gap-0.5">
          <Badge
            variant="outline"
            className={`w-fit rounded-full ${status.className}`}
          >
            {status.label}
          </Badge>
          {status.hint && (
            <span className="text-[11px] text-foreground-subtle">
              {status.hint}
            </span>
          )}
        </div>
      </td>

      {/* Joined */}
      <td className="hidden px-4 py-3 text-sm text-foreground-muted md:table-cell">
        {formatJoinedAt(member.joinedAt)}
      </td>

      {/* Actions */}
      <td className="px-4 py-3 text-right">
        <MemberActionsMenu
          member={member}
          viewerUserId={viewerUserId}
          viewerRole={viewerRole}
          onAction={onAction}
        />
      </td>
    </tr>
  );
}