// lib/hooks/useInventory.ts
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, ApiError } from "@/lib/api/client";
import { inventoryKeys } from "@/lib/query-keys";

import {
  CreateStockAdjustmentInput,
  CreateStockConsumptionInput,
  CreateStockItemInput,
  CreateStockPurchaseInput,
  CurrentStock,
  ResolveAlertInput,
  StockAdjustment,
  StockAlert,
  StockConsumption,
  StockItem,
  StockPurchase,
  StockStatusSummary,
  UpdateStockItemInput,
  VoidRecordInput,StockLot,
  LotStatus
} from "@/types/inventory";


function getMutationErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.name === "NetworkError") {
    return "Network error. Please check your connection.";
  }
  return fallback;
}

// ─────────────────────────────────────────────────────────────────────────────
// QUERIES
// ─────────────────────────────────────────────────────────────────────────────

export function useStockItems(
  farmId: string,
  category?: string,
  includeInactive = false,
) {
  return useQuery({
    queryKey: [
      ...inventoryKeys.items(farmId),
      category ?? "all",
      includeInactive,
    ],
    queryFn: async () => {
      const envelope = await apiClient.get<StockItem[]>(
        `/farms/${farmId}/inventory/items`,
        { category, includeInactive: includeInactive ? "true" : undefined },
      );
      return envelope.data || [];
    },
    enabled: !!farmId,
    staleTime: 60 * 1000,
  });
}

export function useCurrentStock(farmId: string, category?: string) {
  return useQuery({
    queryKey: [...inventoryKeys.current(farmId), category ?? "all"],
    queryFn: async () => {
      const envelope = await apiClient.get<CurrentStock[]>(
        `/farms/${farmId}/inventory/current`,
        { category },
      );
      return envelope.data || [];
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}

export function useCurrentStockItem(farmId: string, itemId: string) {
  return useQuery({
    queryKey: inventoryKeys.currentItem(farmId, itemId),
    queryFn: async () => {
      const envelope = await apiClient.get<CurrentStock>(
        `/farms/${farmId}/inventory/current/${itemId}`,
      );
      return envelope.data;
    },
    enabled: !!farmId && !!itemId,
  });
}

export function usePurchases(
  farmId: string,
  itemId: string,
  limit = 50,
  offset = 0,
) {
  return useQuery({
    queryKey: [...inventoryKeys.purchases(farmId, itemId), { limit, offset }],
    queryFn: async () => {
      const envelope = await apiClient.get<StockPurchase[]>(
        `/farms/${farmId}/inventory/purchases/${itemId}`,
        { limit, offset },
      );
      return envelope.data || [];
    },
    enabled: !!farmId && !!itemId,
    staleTime: 60 * 1000,
  });
}

export interface ConsumptionFilters {
  itemId?: string;
  flockId?: string;
  limit?: number;
  offset?: number;
}

export function useConsumptions(
  farmId: string,
  filters: ConsumptionFilters = {},
) {
  const { itemId, flockId, limit = 50, offset = 0 } = filters;
  return useQuery({
    queryKey: [
      ...inventoryKeys.all,
      farmId,
      "consumption",
      { itemId, flockId, limit, offset },
    ],
    queryFn: async () => {
      const envelope = await apiClient.get<StockConsumption[]>(
        `/farms/${farmId}/inventory/consumption`,
        { itemId, flockId, limit, offset },
      );
      return envelope.data || [];
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}

export function useInventoryAlerts(farmId: string) {
  return useQuery({
    queryKey: inventoryKeys.alerts(farmId),
    queryFn: async () => {
      const envelope = await apiClient.get<StockAlert[]>(
        `/farms/${farmId}/inventory/alerts`,
      );
      return envelope.data || [];
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}

export function useInventorySummary(farmId: string) {
  return useQuery({
    queryKey: inventoryKeys.summary(farmId),
    queryFn: async () => {
      const envelope = await apiClient.get<StockStatusSummary>(
        `/farms/${farmId}/inventory/summary`,
      );
      return envelope.data;
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// SHARED INVALIDATION
// ─────────────────────────────────────────────────────────────────────────────

function invalidateInventoryLists(
  queryClient: ReturnType<typeof useQueryClient>,
  farmId: string,
) {
  queryClient.invalidateQueries({ queryKey: inventoryKeys.items(farmId) });
  queryClient.invalidateQueries({ queryKey: inventoryKeys.current(farmId) });
  queryClient.invalidateQueries({ queryKey: inventoryKeys.summary(farmId) });
  queryClient.invalidateQueries({ queryKey: inventoryKeys.alerts(farmId) });
  // Also drop cached adjustments/lots — they're per-item so we can't target
  // precisely without knowing the itemId, so use a broad prefix.
  queryClient.invalidateQueries({
    queryKey: [...inventoryKeys.all, farmId, "adjustments"],
  });
  queryClient.invalidateQueries({
    queryKey: [...inventoryKeys.all, farmId, "lots"],
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// MUTATIONS — ITEMS
// ─────────────────────────────────────────────────────────────────────────────

export function useCreateStockItem(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateStockItemInput) => {
      const envelope = await apiClient.post<StockItem>(
        `/farms/${farmId}/inventory/items`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateInventoryLists(queryClient, farmId);
      toast.success("Stock item created");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(error, "Unable to create stock item."),
      );
    },
  });
}

export function useUpdateStockItem(farmId: string, itemId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: UpdateStockItemInput) => {
      const envelope = await apiClient.put<StockItem>(
        `/farms/${farmId}/inventory/items/${itemId}`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateInventoryLists(queryClient, farmId);
      queryClient.invalidateQueries({
        queryKey: inventoryKeys.currentItem(farmId, itemId),
      });
      toast.success("Stock item updated");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(error, "Unable to update stock item."),
      );
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// MUTATIONS — PURCHASES
// ─────────────────────────────────────────────────────────────────────────────

export function useRecordPurchase(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateStockPurchaseInput) => {
      const envelope = await apiClient.post<StockPurchase>(
        `/farms/${farmId}/inventory/purchases`,
        data,
      );
      return envelope.data;
    },
    onSuccess: (purchase) => {
      invalidateInventoryLists(queryClient, farmId);
      if (purchase?.itemId) {
        queryClient.invalidateQueries({
          queryKey: inventoryKeys.purchases(farmId, purchase.itemId),
        });
      }
      toast.success("Purchase recorded");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to record purchase."));
    },
  });
}

export function useVoidPurchase(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      purchaseId,
      data,
    }: {
      purchaseId: string;
      data: VoidRecordInput;
    }) => {
      const envelope = await apiClient.post<StockPurchase>(
        `/farms/${farmId}/inventory/purchases/${purchaseId}/void`,
        data,
      );
      return envelope.data;
    },
    onSuccess: (purchase) => {
      invalidateInventoryLists(queryClient, farmId);
      if (purchase?.itemId) {
        queryClient.invalidateQueries({
          queryKey: inventoryKeys.purchases(farmId, purchase.itemId),
        });
      }
      toast.success("Purchase voided");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to void purchase."));
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// MUTATIONS — CONSUMPTION
// ─────────────────────────────────────────────────────────────────────────────

export function useRecordConsumption(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateStockConsumptionInput) => {
      const envelope = await apiClient.post<StockConsumption>(
        `/farms/${farmId}/inventory/consumption`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateInventoryLists(queryClient, farmId);
      queryClient.invalidateQueries({
        queryKey: [...inventoryKeys.all, farmId, "consumption"],
      });
      toast.success("Consumption recorded");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(error, "Unable to record consumption."),
      );
    },
  });
}

export function useVoidConsumption(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      consumptionId,
      data,
    }: {
      consumptionId: string;
      data: VoidRecordInput;
    }) => {
      const envelope = await apiClient.post<StockConsumption>(
        `/farms/${farmId}/inventory/consumption/${consumptionId}/void`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateInventoryLists(queryClient, farmId);
      queryClient.invalidateQueries({
        queryKey: [...inventoryKeys.all, farmId, "consumption"],
      });
      toast.success("Consumption voided");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(error, "Unable to void consumption."),
      );
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// MUTATIONS — ADJUSTMENTS
// ─────────────────────────────────────────────────────────────────────────────

export function useRecordAdjustment(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateStockAdjustmentInput) => {
      const envelope = await apiClient.post<StockAdjustment>(
        `/farms/${farmId}/inventory/adjustments`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateInventoryLists(queryClient, farmId);
      toast.success("Adjustment recorded");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(error, "Unable to record adjustment."),
      );
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// MUTATIONS — ALERTS
// ─────────────────────────────────────────────────────────────────────────────

export function useAcknowledgeAlert(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (alertId: string) => {
      const envelope = await apiClient.put<StockAlert>(
        `/farms/${farmId}/inventory/alerts/${alertId}/acknowledge`,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.alerts(farmId) });
      queryClient.invalidateQueries({
        queryKey: inventoryKeys.summary(farmId),
      });
      toast.success("Alert acknowledged");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(error, "Unable to acknowledge alert."),
      );
    },
  });
}

export function useResolveAlert(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      alertId,
      data,
    }: {
      alertId: string;
      data: ResolveAlertInput;
    }) => {
      const envelope = await apiClient.put<StockAlert>(
        `/farms/${farmId}/inventory/alerts/${alertId}/resolve`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: inventoryKeys.alerts(farmId) });
      queryClient.invalidateQueries({
        queryKey: inventoryKeys.summary(farmId),
      });
      toast.success("Alert resolved");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to resolve alert."));
    },
  });

}


export function useAdjustments(
  farmId: string,
  itemId: string,
  limit = 50,
  offset = 0,
) {
  return useQuery({
    queryKey: [
      ...inventoryKeys.all,
      farmId,
      "adjustments",
      itemId,
      { limit, offset },
    ],
    queryFn: async () => {
      const envelope = await apiClient.get<StockAdjustment[]>(
        `/farms/${farmId}/inventory/adjustments`,
        { itemId, limit, offset },
      );
      return envelope.data || [];
    },
    enabled: !!farmId && !!itemId,
    staleTime: 60 * 1000,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// LOTS
// ─────────────────────────────────────────────────────────────────────────────


export interface LotsFilters {
  itemId?: string;
  status?: LotStatus;
  limit?: number;
  offset?: number;
}

export function useLots(
  farmId: string,
  itemId: string,
  includeEmpty = false,
) {
  return useQuery({
    queryKey: [...inventoryKeys.all, farmId, "lots", itemId, { includeEmpty }],
    queryFn: async () => {
      const envelope = await apiClient.get<StockLot[]>(
        `/farms/${farmId}/inventory/lots`,
        {
          itemId,
          status: includeEmpty ? "all" : "available",
        },
      );
      return envelope.data || [];
    },
    enabled: !!farmId && !!itemId,
    staleTime: 30 * 1000,
  });
}