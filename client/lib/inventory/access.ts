// lib/inventory/access.ts
//
// Who may do what in Inventory. Mirrors the API's InventoryController, which
// is the real gatekeeper — this only stops the UI offering buttons that would
// come back 403.
//
//   read ............ any farm member
//   record usage .... worker, manager, owner
//   acknowledge alert worker, manager, owner
//   everything else . manager, owner   (items, purchases, adjustments,
//                                       voids, resolving alerts)
"use client";

import { useMemo } from "react";
import { useFarmRole } from "@/providers/FarmRoleContext";

export interface InventoryAccess {
  role: string | null;
  /** Define items, record purchases and adjustments, void records, resolve alerts. */
  canManage: boolean;
  /** Record daily usage and acknowledge alerts. */
  canRecordUsage: boolean;
}

/** Pure, so it can be tested without React. Unknown role = no rights. */
export function inventoryAccess(
  role: string | null | undefined,
): InventoryAccess {
  const canManage = role === "owner" || role === "manager";
  return {
    role: role ?? null,
    canManage,
    canRecordUsage: canManage || role === "worker",
  };
}

export function useInventoryAccess(): InventoryAccess {
  const { role } = useFarmRole();
  return useMemo(() => inventoryAccess(role), [role]);
}
