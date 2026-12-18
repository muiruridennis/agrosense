// lib/dashboard/reasons.ts
//
// How a backend signal is presented. Severity (how urgent) and kind (what sort
// of thing it is) are different questions: a suspected issue, a real event and
// a missing record can all be "high", and the UI must not blur them.

import type {
  PortfolioReason,
  PortfolioSignal,
  SignalSource,
} from "@/types/portfolio";

import { formatDay, formatRelative } from "./dates";

export type SignalKind =
  | "event"
  | "warning"
  | "suspected"
  | "financial"
  | "missing";

export const REASON_META: Record<
  PortfolioReason,
  { label: string; kind: SignalKind }
> = {
  real_event: { label: "Event", kind: "event" },
  threshold: { label: "Warning", kind: "warning" },
  verification_needed: { label: "Suspected", kind: "suspected" },
  financial_exposure: { label: "Financial", kind: "financial" },
  missing_data: { label: "Missing data", kind: "missing" },
  insufficient_history: { label: "Not enough history", kind: "missing" },
  stale_records: { label: "Stale records", kind: "missing" },
};

export const SOURCE_CTA: Record<SignalSource, string> = {
  finance: "View finance",
  inventory: "View stock",
  health: "Open health",
  records: "Open flock",
  insight: "View flock",
  vaccination: "View vaccinations",
};

/** Where fixing the problem happens. Only routes that exist in the sidebar. */
export function signalHref(signal: PortfolioSignal): string {
  const farm = `/dashboard/farms/${signal.deepLink.farmId}`;
  const { flockId } = signal.deepLink;

  switch (signal.source) {
    case "finance":
      return `${farm}/finance`;
    case "inventory":
      return `${farm}/inventory`;
    case "vaccination":
      return `${farm}/vaccinations`;
    case "health":
      return signal.reason === "real_event"
        ? `${farm}/health/incidents`
        : `${farm}/health/alerts`;
    case "records":
    case "insight":
    default:
      return flockId ? `${farm}/flocks/${flockId}` : `${farm}/records`;
  }
}

/**
 * Only health events and insights carry a real detection time. For finance,
 * inventory and records the backend stamps `detectedAt` with the request time,
 * so showing it would claim "detected just now" about something weeks old.
 */
export function signalTimeLabel(
  signal: PortfolioSignal,
  nowIso: string,
): string | null {
  if (signal.source === "health" || signal.source === "insight") {
    return `Detected ${formatRelative(signal.detectedAt, nowIso)}`;
  }
  // `dataThrough` means different things per source: the last record's date for
  // records, but "as of" (today) for finance. Say which.
  if (signal.source === "records" && signal.dataThrough) {
    return `Last record ${formatDay(signal.dataThrough)}`;
  }
  if (signal.source === "finance" && signal.dataThrough) {
    return `As of ${formatDay(signal.dataThrough)}`;
  }
  return null;
}