// hooks/useFinance.ts
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, ApiError } from "@/lib/api/client";
import {
  AgingReport,
  BudgetVsActual,
  CashOutlookResponse,
  CashPositionResponse,
  CostEntry,
  CreateCostInput,
  CreateRevenueInput,
  InsightsResponse,
  MetaResponse,
  RevenueEntry,
  SummaryResponse,
  CostFilters,
  FinancePayment,
  PaymentFilters,
  RevenueFilters,
  TrendResponse,
  PaymentMethod,
} from "@/types/finance";

// ── Query keys ────────────────────────────────────────────────────────────
export const financeKeys = {
  all: ["finance"] as const,
  meta: (farmId: string) => [...financeKeys.all, farmId, "meta"] as const,
  summary: (farmId: string, from: string, to: string) =>
    [...financeKeys.all, farmId, "summary", from, to] as const,
  cashPosition: (farmId: string) =>
    [...financeKeys.all, farmId, "cash", "position"] as const,
  cashOutlook: (farmId: string, days: number) =>
    [...financeKeys.all, farmId, "cash", "outlook", days] as const,
  receivables: (farmId: string) =>
    [...financeKeys.all, farmId, "receivables"] as const,
  payables: (farmId: string) =>
    [...financeKeys.all, farmId, "payables"] as const,
  insights: (farmId: string) =>
    [...financeKeys.all, farmId, "insights"] as const,
  budget: (farmId: string, period: string) =>
    [...financeKeys.all, farmId, "budget", period] as const,
  costs: (farmId: string, limit: number) =>
    [...financeKeys.all, farmId, "costs", { limit }] as const,
  revenue: (farmId: string, limit: number) =>
    [...financeKeys.all, farmId, "revenue", { limit }] as const,
};

function getErr(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  return fallback;
}

// ── Queries ───────────────────────────────────────────────────────────────
export function useFinanceMeta(farmId: string) {
  return useQuery({
    queryKey: financeKeys.meta(farmId),
    queryFn: async () => {
      const env = await apiClient.get<MetaResponse>(
        `/farms/${farmId}/finance/meta`,
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: Infinity,
  });
}

export function useFinanceSummary(farmId: string, from: string, to: string) {
  return useQuery({
    queryKey: financeKeys.summary(farmId, from, to),
    queryFn: async () => {
      const env = await apiClient.get<SummaryResponse>(
        `/farms/${farmId}/finance/reports/summary`,
        { from, to, compare: "true" },
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 60 * 1000,
  });
}

export function useCashPosition(farmId: string) {
  return useQuery({
    queryKey: financeKeys.cashPosition(farmId),
    queryFn: async () => {
      const env = await apiClient.get<CashPositionResponse>(
        `/farms/${farmId}/finance/cash/position`,
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}

export function useCashOutlook(farmId: string, days = 30) {
  return useQuery({
    queryKey: financeKeys.cashOutlook(farmId, days),
    queryFn: async () => {
      const env = await apiClient.get<CashOutlookResponse>(
        `/farms/${farmId}/finance/cash/outlook`,
        { days },
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 60 * 1000,
  });
}

export function useReceivables(farmId: string) {
  return useQuery({
    queryKey: financeKeys.receivables(farmId),
    queryFn: async () => {
      const env = await apiClient.get<AgingReport>(
        `/farms/${farmId}/finance/reports/receivables`,
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 60 * 1000,
  });
}

export function usePayables(farmId: string) {
  return useQuery({
    queryKey: financeKeys.payables(farmId),
    queryFn: async () => {
      const env = await apiClient.get<AgingReport>(
        `/farms/${farmId}/finance/reports/payables`,
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 60 * 1000,
  });
}

export function useInsights(farmId: string) {
  return useQuery({
    queryKey: financeKeys.insights(farmId),
    queryFn: async () => {
      const env = await apiClient.get<InsightsResponse>(
        `/farms/${farmId}/finance/insights`,
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 60 * 1000,
  });
}

export function useBudget(farmId: string, period: string) {
  return useQuery({
    queryKey: financeKeys.budget(farmId, period),
    queryFn: async () => {
      const env = await apiClient.get<BudgetVsActual>(
        `/farms/${farmId}/finance/budgets/${period}`,
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 60 * 1000,
  });
}

export function useRecentCosts(farmId: string, limit = 10) {
  return useQuery({
    queryKey: financeKeys.costs(farmId, limit),
    queryFn: async () => {
      const env = await apiClient.get<{ items: CostEntry[]; total: number }>(
        `/farms/${farmId}/finance/costs`,
        { limit, offset: 0 },
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}

export function useRecentRevenue(farmId: string, limit = 10) {
  return useQuery({
    queryKey: financeKeys.revenue(farmId, limit),
    queryFn: async () => {
      const env = await apiClient.get<{ items: RevenueEntry[]; total: number }>(
        `/farms/${farmId}/finance/revenue`,
        { limit, offset: 0 },
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}

// ── Mutations ─────────────────────────────────────────────────────────────
function invalidateAll(qc: ReturnType<typeof useQueryClient>, farmId: string) {
  qc.invalidateQueries({ queryKey: financeKeys.all });
}

export function useCreateCost(farmId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateCostInput) => {
      const env = await apiClient.post<CostEntry>(
        `/farms/${farmId}/finance/costs`,
        input,
      );
      return env.data;
    },
    onSuccess: () => {
      invalidateAll(qc, farmId);
      toast.success("Cost recorded");
    },
    onError: (err) => toast.error(getErr(err, "Unable to record cost.")),
  });
}

export function useCreateRevenue(farmId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateRevenueInput) => {
      const env = await apiClient.post<RevenueEntry>(
        `/farms/${farmId}/finance/revenue`,
        input,
      );
      return env.data;
    },
    onSuccess: () => {
      invalidateAll(qc, farmId);
      toast.success("Revenue recorded");
    },
    onError: (err) => toast.error(getErr(err, "Unable to record revenue.")),
  });
}

// ── Trends ────────────────────────────────────────────────────────────────
export function useTrend(
  farmId: string,
  from: string,
  to: string,
  granularity: "day" | "week" | "month" = "month",
) {
  return useQuery({
    queryKey: [...financeKeys.all, farmId, "trend", { from, to, granularity }],
    queryFn: async () => {
      const env = await apiClient.get<TrendResponse>(
        `/farms/${farmId}/finance/reports/trend`,
        { from, to, granularity },
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 60 * 1000,
  });
}

// ── Extended list queries ─────────────────────────────────────────────────
export function useCosts(farmId: string, filters: CostFilters = {}) {
  return useQuery({
    queryKey: [...financeKeys.all, farmId, "costs", "list", filters],
    queryFn: async () => {
      const env = await apiClient.get<{ items: CostEntry[]; total: number }>(
        `/farms/${farmId}/finance/costs`,
        filters as Record<string, unknown>,
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}

export function useCost(farmId: string, id: string) {
  return useQuery({
    queryKey: [...financeKeys.all, farmId, "costs", "detail", id],
    queryFn: async () => {
      const env = await apiClient.get<{
        entry: CostEntry;
        payments: FinancePayment[];
      }>(`/farms/${farmId}/finance/costs/${id}`);
      return env.data;
    },
    enabled: !!farmId && !!id,
  });
}

export function useRevenueList(farmId: string, filters: RevenueFilters = {}) {
  return useQuery({
    queryKey: [...financeKeys.all, farmId, "revenue", "list", filters],
    queryFn: async () => {
      const env = await apiClient.get<{ items: RevenueEntry[]; total: number }>(
        `/farms/${farmId}/finance/revenue`,
        filters as Record<string, unknown>,
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}

export function useRevenue(farmId: string, id: string) {
  return useQuery({
    queryKey: [...financeKeys.all, farmId, "revenue", "detail", id],
    queryFn: async () => {
      const env = await apiClient.get<{
        entry: RevenueEntry;
        payments: FinancePayment[];
      }>(`/farms/${farmId}/finance/revenue/${id}`);
      return env.data;
    },
    enabled: !!farmId && !!id,
  });
}

export function usePayments(farmId: string, filters: PaymentFilters = {}) {
  return useQuery({
    queryKey: [...financeKeys.all, farmId, "payments", "list", filters],
    queryFn: async () => {
      const env = await apiClient.get<{
        items: FinancePayment[];
        total: number;
      }>(`/farms/${farmId}/finance/payments`, filters as Record<string, unknown>);
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}

// ── Void mutations ────────────────────────────────────────────────────────
export function useVoidCost(farmId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const env = await apiClient.post<CostEntry>(
        `/farms/${farmId}/finance/costs/${id}/void`,
        { reason },
      );
      return env.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.all });
      toast.success("Cost voided");
    },
    onError: (err) => toast.error(getErr(err, "Unable to void cost.")),
  });
}

export function useVoidRevenue(farmId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const env = await apiClient.post<RevenueEntry>(
        `/farms/${farmId}/finance/revenue/${id}/void`,
        { reason },
      );
      return env.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.all });
      toast.success("Revenue voided");
    },
    onError: (err) => toast.error(getErr(err, "Unable to void revenue.")),
  });
}

export function useVoidPayment(farmId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const env = await apiClient.post<{
        payment: FinancePayment;
        entry: CostEntry | RevenueEntry;
      }>(`/farms/${farmId}/finance/payments/${id}/void`, { reason });
      return env.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.all });
      toast.success("Payment voided");
    },
    onError: (err) => toast.error(getErr(err, "Unable to void payment.")),
  });
}
// ── Unpaid entries (for the record-payment dialog) ────────────────────────
export function useUnpaidEntries(
  farmId: string,
  direction: "cost" | "revenue",
  enabled: boolean,
) {
  return useQuery({
    queryKey: [...financeKeys.all, farmId, "unpaid", direction],
    queryFn: async () => {
      const endpoint =
        direction === "cost"
          ? `/farms/${farmId}/finance/costs`
          : `/farms/${farmId}/finance/revenue`;

      // Fetch both unpaid + partial (they both have outstanding > 0)
      const [unpaid, partial] = await Promise.all([
        apiClient.get<{ items: Array<any>; total: number }>(endpoint, {
          paymentStatus: "unpaid",
          limit: 200,
          offset: 0,
        }),
        apiClient.get<{ items: Array<any>; total: number }>(endpoint, {
          paymentStatus: "partial",
          limit: 200,
          offset: 0,
        }),
      ]);

      const combined = [
        ...(unpaid.data?.items ?? []),
        ...(partial.data?.items ?? []),
      ];

      // Filter out non-cash entries (stock_usage is not payable)
      return combined
        .filter((e) => e.outstanding > 0)
        .filter(
          (e) => direction !== "cost" || e.entryType !== "stock_usage",
        )
        .sort((a, b) => a.entryDate.localeCompare(b.entryDate));
    },
    enabled: !!farmId && enabled,
    staleTime: 30 * 1000,
  });
}

// ── Record payment mutation ───────────────────────────────────────────────
export function useRecordPayment(farmId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      costEntryId?: string;
      revenueEntryId?: string;
      amount: number;
      paidDate: string;
      method: PaymentMethod;
      reference?: string;
      notes?: string;
      clientRequestId?: string;
    }) => {
      const env = await apiClient.post<{
        payment: FinancePayment;
        entry: CostEntry | RevenueEntry;
      }>(`/farms/${farmId}/finance/payments`, input);
      return env.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: financeKeys.all });
      toast.success("Payment recorded");
    },
    onError: (err) => toast.error(getErr(err, "Unable to record payment.")),
  });
}
