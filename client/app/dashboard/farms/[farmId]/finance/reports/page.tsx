"use client";

import { useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useScope } from "@/lib/hooks/useScope";
import {
  useBudget,
  useFinanceSummary,
  useInsights,
  usePayables,
  useReceivables,
  useTrend,
} from "@/lib/hooks/useFinance";
import {
  currentMonth,
  periodRange,
  PeriodPreset,
} from "@/utils/finance.utils";
import { FinancePageHeader } from "../components/finance-page-header";
import { ReportSection } from "../components/report-section";
import { RevenueCostsChart } from "../components/charts/revenue-costs-chart";
import { CashFlowChart } from "../components/charts/cash-flow-chart";
import { CategoryDonut } from "../components/charts/category-donut";
import { AgingChart } from "../components/charts/aging-chart";
import { InsightsPanel } from "../components/insights-panel";
import { BudgetStrip } from "../components/budget-strip";
import { PnlBreakdown } from "../components/pnl-breakdown";

const PRESETS: Record<PeriodPreset, string> = {
  this_month: "This month",
  last_month: "Last month",
  last_30_days: "Last 30 days",
  last_90_days: "Last 90 days",
  this_year: "This year",
};

export default function ReportsPage() {
  const { farmId } = useScope();
  const [preset, setPreset] = useState<PeriodPreset>("last_90_days");
  const [granularity, setGranularity] = useState<
    "day" | "week" | "month"
  >("month");

  const range = useMemo(() => periodRange(preset), [preset]);
  const period = currentMonth();

  const summary = useFinanceSummary(farmId ?? "", range.from, range.to);
  const trend = useTrend(farmId ?? "", range.from, range.to, granularity);
  const receivables = useReceivables(farmId ?? "");
  const payables = usePayables(farmId ?? "");
  const insights = useInsights(farmId ?? "");
  const budget = useBudget(farmId ?? "", period);

  const periodLabel = PRESETS[preset].toLowerCase();

  return (
    <div className="space-y-8">
      <FinancePageHeader
        icon={BarChart3}
        title="Reports"
        subtitle="Understand how the farm is performing — trends, category breakdowns, cash position and what needs attention."
        actions={
          <>
            <Select
              value={preset}
              onValueChange={(v) => setPreset(v as PeriodPreset)}
            >
              <SelectTrigger className="h-9 w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(PRESETS) as PeriodPreset[]).map((p) => (
                  <SelectItem key={p} value={p}>
                    {PRESETS[p]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={granularity}
              onValueChange={(v) =>
                setGranularity(v as "day" | "week" | "month")
              }
            >
              <SelectTrigger className="h-9 w-[110px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="day">Daily</SelectItem>
                <SelectItem value="week">Weekly</SelectItem>
                <SelectItem value="month">Monthly</SelectItem>
              </SelectContent>
            </Select>
          </>
        }
      />

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 1. PERFORMANCE                                             */}
      {/* ═══════════════════════════════════════════════════════════ */}
      <ReportSection
        title="Performance"
        description={`How revenue and costs have moved over the ${periodLabel}.`}
      >
        <Card className="p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold">Revenue vs costs</h3>
            <p className="text-xs text-foreground-subtle">
              Accrual basis — revenue earned and costs incurred, by entry date.
            </p>
          </div>
          {trend.isLoading ? (
            <Skeleton className="h-72 w-full" />
          ) : trend.data && trend.data.points.length > 0 ? (
            <RevenueCostsChart points={trend.data.points} />
          ) : (
            <p className="py-12 text-center text-sm text-foreground-subtle">
              No data in this period.
            </p>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold">Cash flow</h3>
            <p className="text-xs text-foreground-subtle">
              Money actually received and paid, by payment date.
            </p>
          </div>
          {trend.isLoading ? (
            <Skeleton className="h-72 w-full" />
          ) : trend.data && trend.data.points.length > 0 ? (
            <CashFlowChart points={trend.data.points} />
          ) : (
            <p className="py-12 text-center text-sm text-foreground-subtle">
              No data in this period.
            </p>
          )}
        </Card>
      </ReportSection>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 2. BREAKDOWN                                               */}
      {/* ═══════════════════════════════════════════════════════════ */}
      <ReportSection
        title="Breakdown"
        description="Where the money came from and where it went."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <div className="mb-4">
              <h3 className="text-base font-semibold">Expenses by category</h3>
              <p className="text-xs text-foreground-subtle">
                Direct and overhead costs combined.
              </p>
            </div>
            {summary.isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : summary.data ? (
              <CategoryDonut
                items={summary.data.costs.byCategory.map((c) => ({
                  label: c.category,
                  amount: c.amount,
                }))}
              />
            ) : null}
          </Card>

          <Card className="p-5">
            <div className="mb-4">
              <h3 className="text-base font-semibold">Revenue by category</h3>
              <p className="text-xs text-foreground-subtle">
                Sales grouped by product.
              </p>
            </div>
            {summary.isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : summary.data ? (
              <CategoryDonut
                items={summary.data.revenue.byCategory.map((c) => ({
                  label: c.category,
                  amount: c.amount,
                }))}
              />
            ) : null}
          </Card>
        </div>

        {summary.data && <PnlBreakdown summary={summary.data} />}
      </ReportSection>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 3. WHAT'S OWED                                             */}
      {/* ═══════════════════════════════════════════════════════════ */}
      <ReportSection
        title="What's owed"
        description="Money in and out, by age — and how you're tracking against the budget."
      >
        <Card className="p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold">Aging</h3>
            <p className="text-xs text-foreground-subtle">
              Outstanding receivables and payables, bucketed by days overdue.
            </p>
          </div>
          {receivables.isLoading || payables.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : receivables.data && payables.data ? (
            <AgingChart
              receivables={receivables.data}
              payables={payables.data}
            />
          ) : null}
        </Card>

        {budget.data && <BudgetStrip data={budget.data} />}
      </ReportSection>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 4. INSIGHTS                                                */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {insights.data && (
        <ReportSection
          title="Insights"
          description="Patterns detected from your ledger, with suggested actions."
        >
          <InsightsPanel data={insights.data} max={20} />
        </ReportSection>
      )}
    </div>
  );
}