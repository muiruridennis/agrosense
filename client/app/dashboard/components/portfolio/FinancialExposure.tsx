// app/dashboard/components/portfolio/FinancialExposure.tsx
//
// "Am I making money?" Revenue, costs and operating profit for the finance
// period, plus who owes the farm money.
//
// Honesty rules:
//   - Operating profit `null` shows "—" with the reason. Never zero.
//   - When costs are incomplete, say why: a profit built on unrecorded feed is
//     not the real profit.
//   - Period-over-period changes stay hidden until the backend labels the
//     previous period (showMoneyDelta in lib/dashboard/metrics.ts), the same
//     rule the key-figures band follows, so the page never shows a figure in
//     one place and hides it in another.
//   - No finance access: an explanation, not a missing section. A user needs to
//     know finance exists.
//   - Overdue receivables of 0 are shown as a clean state, not hidden.

"use client";

import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2, Lock } from "lucide-react";

import { cn } from "@/lib/utils";
import type { CostsQuality, PortfolioMoney } from "@/types/portfolio";
import { formatRange } from "@/lib/dashboard/dates";
import { formatKes, plural } from "@/lib/dashboard/format";
import { compare, showMoneyDelta } from "@/lib/dashboard/metrics";

import { ComparisonBadge } from "./ComparisonBadge";
import { Panel } from "./Panel";

function CostsQualityNotice({ quality }: { quality: CostsQuality }) {
  if (quality.status === "complete") return null;

  return (
    <div
      className={cn(
        "mt-4 flex items-start gap-2 rounded-md border px-3 py-2 text-xs",
        quality.status === "unavailable"
          ? "border-danger/25 bg-danger-bg/40"
          : "border-warning/25 bg-warning-bg/40",
      )}
    >
      <AlertCircle
        className={cn("mt-0.5 size-3.5 shrink-0", quality.status === "unavailable" ? "text-danger" : "text-warning")}
        aria-hidden
      />
      <div>
        <p className="font-medium text-foreground">
          {quality.status === "unavailable" ? "Profit cannot be computed" : "Profit may be overstated"}
        </p>
        {quality.reason && <p className="mt-0.5 text-foreground-muted">{quality.reason}</p>}
      </div>
    </div>
  );
}

function Figure({
  label,
  value,
  caption,
  tone,
  change,
}: {
  label: string;
  value: string;
  caption?: string;
  tone?: "muted" | "danger";
  change?: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs text-foreground-muted">{label}</dt>
      <dd
        className={cn(
          "numeric mt-1 text-xl font-semibold",
          tone === "muted" ? "text-foreground-muted" : tone === "danger" ? "text-danger" : "text-foreground",
        )}
      >
        {value}
      </dd>
      {change && <dd className="mt-1">{change}</dd>}
      {caption && <dd className="mt-0.5 text-xs text-foreground-subtle">{caption}</dd>}
    </div>
  );
}

export function FinancialExposure({
  money,
  financeHref,
}: {
  money: PortfolioMoney | null;
  /** Null when no single farm is in context: the link is then hidden. */
  financeHref: string | null;
}) {
  if (!money) {
    return (
      <Panel id="finance" title="Money" question="Am I making money?">
        <div className="surface-inset flex items-start gap-3 p-4">
          <Lock className="mt-0.5 size-4 shrink-0 text-foreground-subtle" aria-hidden />
          <div>
            <p className="text-sm font-medium text-foreground">Finance is not part of your role</p>
            <p className="mt-0.5 text-xs text-foreground-muted">
              Ask an owner or manager if you need financial visibility.
            </p>
          </div>
        </div>
      </Panel>
    );
  }

  const {
    revenue,
    costs,
    operatingProfit,
    profitReason,
    overdueReceivables,
    overdueBuyerCount,
    oldestOverdueDays,
    topDebtors,
    receivablesOutstanding,
    farmsIncluded,
    farmsTotal,
    costsQuality,
    period,
    change,
  } = money;

  // The backend caps the debtor list; say so rather than let the rows look like a total.
  const hiddenBuyers = Math.max(0, overdueBuyerCount - topDebtors.length);
  const hiddenAmount = Math.max(
    0,
    overdueReceivables - topDebtors.reduce((sum, debtor) => sum + debtor.amount, 0),
  );

  // `showMoneyDelta` expects `{ change, previous }`. `money` is a superset of
  // that shape, so pass it through and let the helper decide — this is the one
  // place that owns the "is a money delta allowed to render?" rule.
  const moneyDeltaAllowed = showMoneyDelta(money);

  const delta = (
    pct: number | null | undefined,
    key: "revenue" | "profit",
  ) =>
    moneyDeltaAllowed && pct != null
      ? (
          <ComparisonBadge
            comparison={compare(key, {
              pct,
              basis: "vs previous period",
            })}
          />
        )
      : undefined;

  return (
    <Panel
      id="finance"
      title="Money"
      question="Am I making money?"
      action={
        financeHref ? (
          <Link href={financeHref} className="inline-flex items-center gap-1 text-xs font-medium text-primary-text hover:underline">
            Open finance
            <ArrowRight className="size-3" aria-hidden />
          </Link>
        ) : undefined
      }
    >
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Figure label="Revenue" value={formatKes(revenue)} change={delta(change?.revenuePct, "revenue")} />
        <Figure label="Costs" value={formatKes(costs)} />
        <Figure
          label="Operating profit"
          value={operatingProfit === null ? "—" : formatKes(operatingProfit)}
          tone={operatingProfit === null ? "muted" : operatingProfit < 0 ? "danger" : undefined}
          caption={operatingProfit === null && profitReason === "no_costs_recorded" ? "No costs recorded yet" : undefined}
        />
      </dl>

      <CostsQualityNotice quality={costsQuality} />

      <div className="mt-5 border-t border-border pt-4">
        {overdueReceivables > 0 ? (
          <>
            <p className="text-sm text-foreground">
              <span className="numeric font-semibold text-warning">{formatKes(overdueReceivables)}</span>{" "}
              overdue from {plural(overdueBuyerCount, "buyer")}
              {oldestOverdueDays !== null && <span className="text-foreground-muted"> · oldest {oldestOverdueDays} days</span>}
            </p>
            {topDebtors.length > 0 && (
              <ul className="mt-2 divide-y divide-border/60">
                {topDebtors.map((debtor) => (
                  <li key={debtor.buyerName} className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
                    <span className="min-w-0 truncate text-foreground">{debtor.buyerName}</span>
                    <span className="numeric shrink-0 text-foreground-muted">
                      {formatKes(debtor.amount)}
                      <span className="ml-2 text-xs text-foreground-subtle">{debtor.oldestOverdueDays}d</span>
                    </span>
                  </li>
                ))}
                {hiddenBuyers > 0 && (
                  <li className="flex items-baseline justify-between gap-3 py-1.5 text-sm text-foreground-muted">
                    <span>+{plural(hiddenBuyers, "more buyer")}</span>
                    <span className="numeric shrink-0">{formatKes(hiddenAmount)}</span>
                  </li>
                )}
              </ul>
            )}
          </>
        ) : (
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden />
            <p className="text-sm text-foreground">
              No overdue receivables
              <span className="text-foreground-muted">
                {receivablesOutstanding > 0 ? ` · ${formatKes(receivablesOutstanding)} outstanding, all current` : " · all accounts up to date"}
              </span>
            </p>
          </div>
        )}
      </div>

      <p className="mt-4 text-xs text-foreground-subtle">
        Month to date · {formatRange(period.from, period.to)} · accrual basis
        {farmsIncluded < farmsTotal && ` · ${farmsIncluded} of ${farmsTotal} farms included`}
      </p>
    </Panel>
  );
}