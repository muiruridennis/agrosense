// lib/dashboard/actions.ts
//
// The quick-action registry. Every entry points at a route that exists in the
// sidebar (navigation-data.ts). Add an entry here only after checking its
// route: a button with no destination is worse than no button.
//
// Not included yet, because no dedicated route is known for them: "record
// mortality", "add health observation", "record an expense". Daily records,
// health incidents and costs are list pages today; add the create routes when
// they exist.

import {
  ClipboardList,
  Egg,
  Lightbulb,
  Package,
  Receipt,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";

export interface QuickAction {
  id: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  /** Appended to /dashboard/farms/:farmId */
  path: string;
  /** Hidden unless the user can see finance (data.money is non-null). */
  needsFinance?: boolean;
  primary?: boolean;
}

export const QUICK_ACTIONS: readonly QuickAction[] = [
  {
    id: "records",
    label: "Daily records",
    hint: "Log and review flock records",
    icon: ClipboardList,
    path: "/records",
    primary: true,
  },
  {
    id: "flocks",
    label: "Flocks",
    hint: "All flocks on the farm",
    icon: Egg,
    path: "/flocks",
  },
  {
    id: "health",
    label: "Health incidents",
    hint: "Open and past incidents",
    icon: Stethoscope,
    path: "/health/incidents",
  },
  {
    id: "inventory",
    label: "Inventory",
    hint: "Stock levels and movements",
    icon: Package,
    path: "/inventory",
  },
  {
    id: "costs",
    label: "Costs",
    hint: "Record and review expenses",
    icon: Receipt,
    path: "/finance/costs",
    needsFinance: true,
  },
  {
    id: "insights",
    label: "Insights",
    hint: "Everything the engine found",
    icon: Lightbulb,
    path: "/insights",
  },
];

export const farmPath = (farmId: string, path = ""): string =>
  `/dashboard/farms/${farmId}${path}`;