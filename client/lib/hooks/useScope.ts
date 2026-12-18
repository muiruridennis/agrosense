// // lib/hooks/useScope.ts
// "use client";

// import { useParams } from "next/navigation";

// /**
//  * The URL is the ONLY source of truth for scope.
//  *
//  *   /dashboard/farms/:farmId/*  → farm scope
//  *   anything else under /dashboard/* → portfolio
//  *
//  * There is no store fallback. If a page needs a farm and the URL doesn't
//  * have one, redirect to the farm picker — don't invent a farm from state.
//  */
// export function useScope() {
//   const params = useParams<{ farmId?: string }>();
//   const farmId = params?.farmId ?? null;

//   return {
//     scope: farmId
//       ? ({ type: "farm", farmId } as const)
//       : ({ type: "all" } as const),
//     farmId,
//     isFarmScope: !!farmId,
//     isPortfolioScope: !farmId,
//   };
// }
// lib/hooks/useScope.ts
"use client";

import { useParams, useSearchParams } from "next/navigation";

/**
 * The URL is the ONLY source of truth for scope.
 *
 * Two URL shapes resolve to farm scope:
 *   /dashboard/farms/:farmId/*      → farm (path)
 *   /dashboard?farmId=<uuid>        → farm (query — used by the dashboard page)
 *
 * Any other /dashboard URL without a farmId is portfolio scope.
 *
 * There is no store fallback. If a page needs a farm and the URL doesn't
 * have one, redirect to the farm picker — don't invent a farm from state.
 */
export function useScope() {
  const params = useParams<{ farmId?: string }>();
  const searchParams = useSearchParams();

  const pathFarmId = params?.farmId ?? null;
  const queryFarmId = searchParams.get("farmId");
  const farmId = pathFarmId ?? queryFarmId ?? null;

  return {
    scope: farmId
      ? ({ type: "farm", farmId } as const)
      : ({ type: "all" } as const),
    farmId,
    isFarmScope: !!farmId,
    isPortfolioScope: !farmId,
  };
}