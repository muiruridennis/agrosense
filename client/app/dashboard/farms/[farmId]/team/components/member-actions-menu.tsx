"use client";

import {
  MoreHorizontal,
  Pencil,
  Send,
  Shield,
  Trash2,
  Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FarmMember, FarmMemberRole } from "@/types/farm-members";
import type { MemberAction } from "./member-row";

interface Props {
  member: FarmMember;
  viewerUserId: string;
  viewerRole: FarmMemberRole;
  onAction: (action: MemberAction, member: FarmMember) => void;
}

export function MemberActionsMenu({
  member,
  viewerUserId,
  viewerRole,
  onAction,
}: Props) {
  const isSelf = member.userId === viewerUserId;
  const isOwner = viewerRole === FarmMemberRole.OWNER;
  const isManager = viewerRole === FarmMemberRole.MANAGER;
  const isTargetOwner = member.role === FarmMemberRole.OWNER;
  const isTargetManager = member.role === FarmMemberRole.MANAGER;
  const isPending =
    member.status === "pending-login" ||
    member.status === "expired-code" ||
    member.status === "locked";

  // ── Role-based permissions ─────────────────────────────────────────
  // Nobody can do anything to the owner.
  if (isTargetOwner) {
    return null;
  }

  // Managers can only touch workers, and never themselves.
  const canManage =
    isOwner && !isSelf
      ? true
      : isManager && !isSelf && !isTargetManager;

  const canSendCode = canManage && isPending;
  const canTransferOwnership = isOwner && !isSelf;

  // If no action is available, don't render the trigger at all.
  if (!canManage && !canTransferOwnership) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label={`Actions for ${member.user.fullName}`}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {canManage && (
          <>
            <DropdownMenuItem
              onClick={() => onAction("change-role", member)}
            >
              <Pencil className="mr-2 size-4" />
              Change role
            </DropdownMenuItem>

            {canSendCode && (
              <DropdownMenuItem
                onClick={() => onAction("send-code", member)}
              >
                <Send className="mr-2 size-4" />
                Send new code
              </DropdownMenuItem>
            )}
          </>
        )}

        {canTransferOwnership && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onAction("transfer-ownership", member)}
            >
              <Shield className="mr-2 size-4" />
              Transfer ownership
            </DropdownMenuItem>
          </>
        )}

        {canManage && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onAction("remove", member)}
              className="text-danger focus:text-danger"
            >
              <Trash2 className="mr-2 size-4" />
              Remove from farm
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}