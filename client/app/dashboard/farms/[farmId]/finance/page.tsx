"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
  useCashOutlook,
  useCashPosition,
  useFinanceSummary,
  useInsights,
  usePayables,
  useReceivables,
  useRecentCosts,
  useRecentRevenue,
} from "@/lib/hooks/useFinance";
import {
  currentMonth,
  formatMoney,
  periodRange,
  PeriodPreset,
} from "@/utils/finance.utils";
import { KpiCards } from "./components/kpi-cards";
import { CashPositionCard } from "./components/cash-position-card";
import { CashOutlookCard } from "./components/cash-outlook-card";
import { InsightsPanel } from "./components/insights-panel";
import { PnlBreakdown } from "./components/pnl-breakdown";
import { AgingSummary } from "./components/aging-summary";
import { BudgetStrip } from "./components/budget-strip";
import { RecentTransactions } from "./components/recent-transactions";
import { AddCostDialog } from "./components/add-cost-dialog";
import { AddRevenueDialog } from "./components/add-revenue-dialog";

const PRESET_LABEL: Record<PeriodPreset, string> = {
  this_month: "This month",
  last_month: "Last month",
  last_30_days: "Last 30 days",
  last_90_days: "Last 90 days",
  this_year: "This year",
};

export default function FinancePage() {
  const { farmId } = useScope();
  const [preset, setPreset] = useState<PeriodPreset>("this_month");
  const [costOpen, setCostOpen] = useState(false);
  const [revenueOpen, setRevenueOpen] = useState(false);

  const range = useMemo(() => periodRange(preset), [preset]);
  const period = currentMonth();

  const summary = useFinanceSummary(farmId ?? "", range.from, range.to);
  const position = useCashPosition(farmId ?? "");
  const outlook = useCashOutlook(farmId ?? "", 30);
  const insights = useInsights(farmId ?? "");
  const receivables = useReceivables(farmId ?? "");
  const payables = usePayables(farmId ?? "");
  const budget = useBudget(farmId ?? "", period);
  const recentCosts = useRecentCosts(farmId ?? "", 10);
  const recentRevenue = useRecentRevenue(farmId ?? "", 10);

  const loading =
    summary.isLoading ||
    position.isLoading ||
    outlook.isLoading ||
    insights.isLoading ||
    receivables.isLoading ||
    payables.isLoading ||
    budget.isLoading;

  const refetchAll = () => {
    summary.refetch();
    position.refetch();
    outlook.refetch();
    insights.refetch();
    receivables.refetch();
    payables.refetch();
    budget.refetch();
    recentCosts.refetch();
    recentRevenue.refetch();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            <Wallet className="size-6 text-primary-text" />
            Finance
          </h1>
          <p className="text-sm text-foreground-muted">
            Profit, cash, payables and receivables — one view.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={preset}
            onValueChange={(v) => setPreset(v as PeriodPreset)}
          >
            <SelectTrigger className="h-9 w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(PRESET_LABEL) as PeriodPreset[]).map((p) => (
                <SelectItem key={p} value={p}>
                  {PRESET_LABEL[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="sm"
            onClick={refetchAll}
            disabled={loading}
          >
            <RefreshCw className="mr-1.5 size-4" />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRevenueOpen(true)}
          >
            <ArrowDownLeft className="mr-1.5 size-4" />
            Add sale
          </Button>
          <Button size="sm" onClick={() => setCostOpen(true)}>
            <Plus className="mr-1.5 size-4" />
            Add cost
          </Button>
        </div>
      </div>

      {/* KPIs */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="mt-3 h-8 w-32" />
            </Card>
          ))}
        </div>
      ) : (
        <KpiCards
          summary={summary.data}
          receivablesTotal={receivables.data?.totalOutstanding}
          payablesTotal={payables.data?.totalOutstanding}
        />
      )}

      {/* Cash row */}
      <div className="grid gap-4 lg:grid-cols-2">
        {loading ? (
          <>
            <Skeleton className="h-48 rounded-lg" />
            <Skeleton className="h-48 rounded-lg" />
          </>
        ) : (
          <>
            <CashPositionCard data={position.data} />
            <CashOutlookCard data={outlook.data} />
          </>
        )}
      </div>

      {/* Insights */}
      {loading ? (
        <Skeleton className="h-64 rounded-lg" />
      ) : (
        <InsightsPanel data={insights.data} />
      )}

      {/* P&L + Aging */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {loading ? (
            <Skeleton className="h-80 rounded-lg" />
          ) : (
            <PnlBreakdown summary={summary.data} />
          )}
        </div>
        <div>
          {loading ? (
            <Skeleton className="h-80 rounded-lg" />
          ) : (
            <AgingSummary
              receivables={receivables.data}
              payables={payables.data}
            />
          )}
        </div>
      </div>

      {/* Budget */}
      {loading ? (
        <Skeleton className="h-40 rounded-lg" />
      ) : (
        <BudgetStrip data={budget.data} />
      )}

      {/* Recent transactions */}
      {loading ? (
        <Skeleton className="h-96 rounded-lg" />
      ) : (
        <RecentTransactions
          costs={recentCosts.data?.items ?? []}
          revenue={recentRevenue.data?.items ?? []}
        />
      )}

      {/* Dialogs */}
      <AddCostDialog
        open={costOpen}
        onOpenChange={setCostOpen}
        farmId={farmId ?? ""}
      />
      <AddRevenueDialog
        open={revenueOpen}
        onOpenChange={setRevenueOpen}
        farmId={farmId ?? ""}
      />
    </div>
  );
}