// utils/farm-members.utils.ts
import {
  FarmMemberRole,
  MemberStatus,
} from "@/types/farm-members";

// ── Labels ────────────────────────────────────────────────────────────────
export const ROLE_LABEL: Record<FarmMemberRole, string> = {
  [FarmMemberRole.OWNER]: "Owner",
  [FarmMemberRole.MANAGER]: "Manager",
  [FarmMemberRole.WORKER]: "Worker",
};

export const STATUS_LABEL: Record<MemberStatus, string> = {
  active: "Active",
  "pending-login": "Pending login",
  "expired-code": "Code expired",
  locked: "Locked",
};

// ── Visuals ──────────────────────────────────────────────────────────────
export interface RoleVisual {
  avatarRing: string;
  badgeClass: string;
  dot: string;
}

export function roleVisual(role: FarmMemberRole): RoleVisual {
  switch (role) {
    case FarmMemberRole.OWNER:
      return {
        avatarRing: "ring-2 ring-[var(--color-accent)]",
        badgeClass:
          "bg-[var(--color-accent-subtle)] text-[var(--color-accent-dark)] border-transparent",
        dot: "bg-[var(--color-accent)]",
      };
    case FarmMemberRole.MANAGER:
      return {
        avatarRing: "ring-1 ring-[var(--color-primary)]/40",
        badgeClass:
          "bg-[var(--color-primary)]/[0.08] text-[var(--color-primary-text)] border-transparent",
        dot: "bg-[var(--color-primary)]",
      };
    default:
      return {
        avatarRing: "ring-1 ring-[var(--color-border)]",
        badgeClass: "bg-[var(--color-muted)] text-[var(--color-foreground-muted)] border-transparent",
        dot: "bg-[var(--color-foreground-subtle)]",
      };
  }
}

export interface StatusVisual {
  label: string;
  className: string;
  /** For the row's sub-text: what to do next. */
  hint?: string;
}

export function statusVisual(
  status: MemberStatus,
  joinedAt: string | null,
): StatusVisual {
  switch (status) {
    case "active":
      return {
        label: "Active",
        className:
          "bg-[var(--color-success-bg)] text-[var(--color-success)] border-transparent",
      };
    case "pending-login": {
      const ageMinutes = joinedAt
        ? Math.max(0, (Date.now() - new Date(joinedAt).getTime()) / 60_000)
        : 0;
      return {
        label: "Pending login",
        className:
          "bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-transparent",
        hint:
          ageMinutes < 2
            ? "Code just sent"
            : ageMinutes < 60
              ? `Waiting ${Math.round(ageMinutes)} min`
              : `Waiting ${Math.round(ageMinutes / 60)}h`,
      };
    }
    case "expired-code":
      return {
        label: "Code expired",
        className:
          "bg-[var(--color-muted)] text-[var(--color-foreground-muted)] border-transparent",
        hint: "Send a new code",
      };
    case "locked":
      return {
        label: "Locked",
        className:
          "bg-[var(--color-danger-bg)] text-[var(--color-danger)] border-transparent",
        hint: "Too many wrong codes",
      };
  }
}

// ── Avatar helpers ────────────────────────────────────────────────────────
export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).slice(0, 2);
  const first = parts[0]?.[0] ?? "?";
  const second = parts[1]?.[0] ?? "";
  return (first + second).toUpperCase();
}

/**
 * Deterministic avatar color from the user id, so the same user always has
 * the same color. 6 rotating accents.
 */
const AVATAR_COLORS = [
  "bg-rose-100 text-rose-700",
  "bg-amber-100 text-amber-700",
  "bg-emerald-100 text-emerald-700",
  "bg-sky-100 text-sky-700",
  "bg-violet-100 text-violet-700",
  "bg-orange-100 text-orange-700",
];

export function avatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

// ── Formatting ────────────────────────────────────────────────────────────
export function formatJoinedAt(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  if (days < 365) {
    const months = Math.floor(days / 30);
    return `${months} ${months === 1 ? "month" : "months"} ago`;
  }
  const years = Math.floor(days / 365);
  return `${years} ${years === 1 ? "year" : "years"} ago`;
}

export function formatRelativeTime(iso: string | null): string {
  if (!iso) return "—";
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function formatExpiresIn(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "expired";
  const hours = Math.floor(ms / 3_600_000);
  if (hours < 1) {
    const minutes = Math.max(1, Math.floor(ms / 60_000));
    return `${minutes} min`;
  }
  return `${hours}h`;
}
import type { MemberAuditAction } from "@/types/farm-members";

// ── Audit labels ──────────────────────────────────────────────────────────
export const AUDIT_ACTION_LABEL: Record<MemberAuditAction, string> = {
  "member.added": "Added member",
  "member.reactivated": "Reactivated member",
  "member.role_changed": "Changed role",
  "member.notes_changed": "Updated notes",
  "member.removed": "Removed member",
  "login_code.issued": "Issued login code",
  "ownership.offered": "Offered ownership",
  "ownership.accepted": "Accepted ownership",
  "ownership.declined": "Declined ownership",
  "ownership.cancelled": "Cancelled ownership offer",
};

export const AUDIT_ACTION_TONE: Record<
  MemberAuditAction,
  "info" | "success" | "warning" | "danger" | "neutral"
> = {
  "member.added": "success",
  "member.reactivated": "success",
  "member.role_changed": "info",
  "member.notes_changed": "neutral",
  "member.removed": "danger",
  "login_code.issued": "neutral",
  "ownership.offered": "warning",
  "ownership.accepted": "success",
  "ownership.declined": "warning",
  "ownership.cancelled": "neutral",
};