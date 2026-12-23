// lib/sales/access.ts
//
// Who may use Sales. Mirrors SalesController, where every route is
// @ManagerOrOwner(): workers have no sales access at all (same rule as Finance).
// This only stops the UI from offering screens/buttons that would come back 403.
"use client";

import { useMemo } from "react";
import { useFarmRole } from "@/providers/FarmRoleContext";

export interface SalesAccess {
  role: string | null;
  /** Can open Sales at all and read its data. */
  canView: boolean;
  /** Create/edit/void sales, record/void payments, manage buyers, confirm ack. */
  canManage: boolean;
}

/** Pure, so it can be tested without React. Unknown role = no access. */
export function salesAccess(role: string | null | undefined): SalesAccess {
  const canManage = role === "owner" || role === "manager";
  return { role: role ?? null, canView: canManage, canManage };
}

export function useSalesAccess(): SalesAccess {
  const { role } = useFarmRole();
  return useMemo(() => salesAccess(role), [role]);
}