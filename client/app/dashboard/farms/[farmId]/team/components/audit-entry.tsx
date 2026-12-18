"use client";

import {
  Plus,
  RotateCcw,
  UserCog,
  StickyNote,
  UserMinus,
  KeyRound,
  ShieldCheck,
  ShieldX,
  ShieldOff,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { FarmMember, MemberAuditEntry } from "@/types/farm-members";
import {
  AUDIT_ACTION_LABEL,
  AUDIT_ACTION_TONE,
  formatRelativeTime,
//   formatDate,
  ROLE_LABEL,
} from "@/utils/farm-members.utils";
import { formatDate } from "@/utils/inventory.utils";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "member.added": Plus,
  "member.reactivated": RotateCcw,
  "member.role_changed": UserCog,
  "member.notes_changed": StickyNote,
  "member.removed": UserMinus,
  "login_code.issued": KeyRound,
  "ownership.offered": ShieldCheck,
  "ownership.accepted": ShieldCheck,
  "ownership.declined": ShieldX,
  "ownership.cancelled": ShieldOff,
};

const TONE_CLASSES: Record<string, string> = {
  success: "bg-success-bg text-success",
  info: "bg-info-bg text-info",
  warning: "bg-warning-bg text-warning",
  danger: "bg-danger-bg text-danger",
  neutral: "bg-muted text-foreground-muted",
};

interface Props {
  entry: MemberAuditEntry;
  members: FarmMember[];
}

export function AuditEntry({ entry, members }: Props) {
  const Icon = ICONS[entry.action] ?? XCircle;
  const tone = AUDIT_ACTION_TONE[entry.action] ?? "neutral";

  // Resolve names from the members list
  const actor = entry.actorUserId
    ? members.find((m) => m.userId === entry.actorUserId)?.user.fullName ??
      "Former member"
    : "System";
  const target = entry.targetUserId
    ? members.find((m) => m.userId === entry.targetUserId)?.user.fullName ??
      "Former member"
    : null;

  const description = buildDescription(entry, actor, target);

  return (
    <div className="flex gap-3 rounded-lg border border-border bg-card p-3.5">
      <div
        className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
          TONE_CLASSES[tone]
        }`}
      >
        <Icon className="size-4" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <p className="text-sm font-medium text-foreground">{description}</p>
          <Badge
            variant="outline"
            className="rounded-full border-transparent bg-muted text-[10px] text-foreground-muted"
          >
            {AUDIT_ACTION_LABEL[entry.action]}
          </Badge>
        </div>

        {entry.reason && (
          <p className="mt-1 text-xs text-foreground-muted">
            <span className="font-medium">Reason:</span> {entry.reason}
          </p>
        )}

        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-foreground-subtle">
          <span title={formatDate(entry.createdAt)}>
            {formatRelativeTime(entry.createdAt)}
          </span>
        </div>
      </div>
    </div>
  );
}

function buildDescription(
  entry: MemberAuditEntry,
  actor: string,
  target: string | null,
): string {
  const who = target ?? "a member";

  switch (entry.action) {
    case "member.added":
      return `${actor} added ${who}`;
    case "member.reactivated":
      return `${actor} re-added ${who}`;
    case "member.role_changed": {
      const from = (entry.before?.role as string) ?? "?";
      const to = (entry.after?.role as string) ?? "?";
      const fromLabel =
        ROLE_LABEL[from as keyof typeof ROLE_LABEL] ?? from;
      const toLabel = ROLE_LABEL[to as keyof typeof ROLE_LABEL] ?? to;
      return `${actor} changed ${who} from ${fromLabel} to ${toLabel}`;
    }
    case "member.notes_changed":
      return `${actor} updated notes for ${who}`;
    case "member.removed":
      return `${actor} removed ${who}`;
    case "login_code.issued":
      return `${actor} issued a login code to ${who}`;
    case "ownership.offered":
      return `${actor} offered ownership to ${who}`;
    case "ownership.accepted":
      return `${who} accepted ownership`;
    case "ownership.declined":
      return `${who} declined ownership`;
    case "ownership.cancelled":
      return `${actor} cancelled the ownership offer to ${who}`;
    default:
      return `${actor} performed an action`;
  }
}