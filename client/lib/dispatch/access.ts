// lib/dispatch/access.ts
//
// Mirrors DispatchController roles:
//   any member   → read dispatches
//   worker+      → prepare, edit, mark ready, release, cancel, receipt
//   manager/owner → authorize, void, read history
"use client";

import { useMemo } from "react";
import { useFarmRole } from "@/providers/FarmRoleContext";

export interface DispatchAccess {
  role: string | null;
  canView: boolean;
  /** Create/edit/ready/release/cancel/receipt — worker, manager, owner. */
  canOperate: boolean;
  /** Authorize a non-sale or over-delivery dispatch — manager, owner. */
  canAuthorize: boolean;
  /** Void a released dispatch — manager, owner. */
  canVoid: boolean;
  /** Read the audit history — manager, owner. */
  canReadHistory: boolean;
}

export function dispatchAccess(role: string | null | undefined): DispatchAccess {
  const manager = role === "owner" || role === "manager";
  const member = manager || role === "worker";
  return {
    role: role ?? null,
    canView: member,
    canOperate: member,
    canAuthorize: manager,
    canVoid: manager,
    canReadHistory: manager,
  };
}

export function useDispatchAccess(): DispatchAccess {
  const { role } = useFarmRole();
  return useMemo(() => dispatchAccess(role), [role]);
}