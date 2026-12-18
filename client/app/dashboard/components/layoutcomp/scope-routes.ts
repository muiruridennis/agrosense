// app/dashboard/components/layout/scope-routes.ts
//
// The single place that knows which pages have a farm scope.
//
//   none      account pages (profile, notifications, help, the farm list):
//             no farm scope exists, so the farm switcher is not shown
//   optional  /dashboard: portfolio by default, one farm with ?farmId=
//   required  /dashboard/farms/:farmId/...: always one farm
//
// The farm modules come from NAVIGATION (every item marked farmScoped), so a
// new module appears here by being added to the sidebar. There is no second
// table to keep in sync and no guessing from URL shapes.

import { NAVIGATION } from "./navigation-data";

export type ScopeMode = "none" | "optional" | "required";

const FARM_PATH = /^\/dashboard\/farms\/([^/]+)(\/.*)?$/;
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Farm module landings, longest first so "/health/incidents" beats "/health". */
const FARM_MODULES = NAVIGATION.flatMap((section) => section.items)
  .filter((item) => item.farmScoped)
  .map((item) => item.href)
  .sort((a, b) => b.length - a.length);

export function scopeModeFor(pathname: string): ScopeMode {
  if (pathname === "/dashboard") return "optional";

  const match = FARM_PATH.exec(pathname);
  return match && UUID.test(match[1]) ? "required" : "none";
}

/** The farm in a farm-scoped path, or null. */
export function farmIdFromPath(pathname: string): string | null {
  const match = FARM_PATH.exec(pathname);
  return match && UUID.test(match[1]) ? match[1] : null;
}

/**
 * Where to go when the user picks a farm, or null when this page has no farm
 * scope. On the dashboard every other query param (period, fixture, ...) is
 * kept, so changing farm does not reset the period the user chose.
 */
export function pathForFarm(
  pathname: string,
  farmId: string,
  search?: URLSearchParams,
): string | null {
  switch (scopeModeFor(pathname)) {
    case "optional": {
      const params = new URLSearchParams(search?.toString() ?? "");
      params.set("farmId", farmId);
      return `/dashboard?${params.toString()}`;
    }

    case "required": {
      const suffix = FARM_PATH.exec(pathname)?.[2] ?? "";
      // Land on the same module's top page. Sub-pages (a specific incident, a
      // specific flock) belong to the old farm and do not exist under the new one.
      const landing = FARM_MODULES.find(
        (href) => suffix === href || suffix.startsWith(`${href}/`),
      );
      return `/dashboard/farms/${farmId}${landing ?? ""}`;
    }

    default:
      return null;
  }
}

/**
 * "All farms" is the portfolio dashboard. It is never an invented module path,
 * because most farm modules have no portfolio-level page.
 */
export function pathForAllFarms(
  pathname: string,
  search?: URLSearchParams,
): string | null {
  switch (scopeModeFor(pathname)) {
    case "optional": {
      const params = new URLSearchParams(search?.toString() ?? "");
      params.delete("farmId");
      const query = params.toString();
      return query ? `/dashboard?${query}` : "/dashboard";
    }

    case "required":
      return "/dashboard";

    default:
      return null;
  }
}