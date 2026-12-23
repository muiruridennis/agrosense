// lib/hooks/useSales.ts
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, ApiError } from "@/lib/api/client";
import type { ApiSuccess } from "@/lib/api/client";

import { salesKeys } from "@/lib/query-keys";

import type {
  AckView,
  Buyer,
  BuyerFilters,
  BuyerListResult,
  CreateBuyerInput,
  CreateSaleInput,
  RecordSalePaymentInput,
  SaleFilters,
  SaleListResult,
  SalePaymentView,
  SaleView,
  UpdateBuyerInput,
  UpdateSaleInput,
  VoidRecordInput,
} from "@/types/sales";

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

export function useSales(farmId: string, filters: SaleFilters) {
  return useQuery({
    queryKey: salesKeys.listFiltered(
      farmId,
      filters as unknown as Record<string, unknown>,
    ),
    queryFn: async () => {
      const envelope = await apiClient.get<ApiSuccess<SaleListResult>>(
        `/farms/${farmId}/sales`,
        filters as unknown as Record<string, unknown>,
      );
      return envelope?.data ?? { items: [], total: 0 };
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}

export function useSale(farmId: string, saleId: string) {
  return useQuery({
    queryKey: salesKeys.detail(farmId, saleId),
    queryFn: async () => {
      const envelope = await apiClient.get<ApiSuccess<SaleView>>(
        `/farms/${farmId}/sales/${saleId}`,
      );
      return envelope.data;
    },
    enabled: !!farmId && !!saleId,
  });
}

export function useSalePayments(
  farmId: string,
  saleId: string,
  includeVoided = false,
) {
  return useQuery({
    queryKey: salesKeys.payments(farmId, saleId, includeVoided),
    queryFn: async () => {
      const envelope = await apiClient.get<ApiSuccess<SalePaymentView[]>>(
        `/farms/${farmId}/sales/${saleId}/payments`,
        { includeVoided: includeVoided ? "true" : undefined },
      );
      return envelope?.data ?? [];
    },
    enabled: !!farmId && !!saleId,
    staleTime: 30 * 1000,
  });
}

export function useAcknowledgement(farmId: string, saleId: string) {
  return useQuery({
    queryKey: salesKeys.acknowledgement(farmId, saleId),
    queryFn: async () => {
      const envelope = await apiClient.get<ApiSuccess<AckView>>(
        `/farms/${farmId}/sales/${saleId}/acknowledgement`,
      );
      return envelope.data;
    },
    enabled: !!farmId && !!saleId,
    staleTime: 15 * 1000,
  });
}

export function useBuyers(farmId: string, filters: BuyerFilters) {
  return useQuery({
    queryKey: salesKeys.buyersFiltered(
      farmId,
      filters as unknown as Record<string, unknown>,
    ),
    queryFn: async () => {
      const envelope = await apiClient.get<ApiSuccess<BuyerListResult>>(
        `/farms/${farmId}/sales/buyers`,
        filters as unknown as Record<string, unknown>,
      );
      return envelope?.data ?? { items: [], total: 0 };
    },
    enabled: !!farmId,
    staleTime: 60 * 1000,
  });
}

export function useBuyer(farmId: string, buyerId: string) {
  return useQuery({
    queryKey: salesKeys.buyer(farmId, buyerId),
    queryFn: async () => {
      const envelope = await apiClient.get<ApiSuccess<Buyer>>(
        `/farms/${farmId}/sales/buyers/${buyerId}`,
      );
      return envelope.data;
    },
    enabled: !!farmId && !!buyerId,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// INVALIDATION
// ─────────────────────────────────────────────────────────────────────────────

function invalidateSalesLists(
  queryClient: ReturnType<typeof useQueryClient>,
  farmId: string,
) {
  queryClient.invalidateQueries({ queryKey: salesKeys.list(farmId) });
}

function invalidateSale(
  queryClient: ReturnType<typeof useQueryClient>,
  farmId: string,
  saleId: string,
) {
  queryClient.invalidateQueries({ queryKey: salesKeys.list(farmId) });
  queryClient.invalidateQueries({ queryKey: salesKeys.detail(farmId, saleId) });
  queryClient.invalidateQueries({
    queryKey: salesKeys.payments(farmId, saleId),
  });
  queryClient.invalidateQueries({
    queryKey: salesKeys.acknowledgement(farmId, saleId),
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// MUTATIONS — SALES
// ─────────────────────────────────────────────────────────────────────────────

export function useCreateSale(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateSaleInput) => {
      const envelope = await apiClient.post<SaleView>(
        `/farms/${farmId}/sales`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateSalesLists(queryClient, farmId);
      toast.success("Sale recorded");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to record sale."));
    },
  });
}

export function useUpdateSale(farmId: string, saleId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: UpdateSaleInput) => {
      const envelope = await apiClient.patch<SaleView>(
        `/farms/${farmId}/sales/${saleId}`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateSale(queryClient, farmId, saleId);
      toast.success("Sale updated");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to update sale."));
    },
  });
}

export function useVoidSale(farmId: string, saleId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: VoidRecordInput) => {
      const envelope = await apiClient.post<SaleView>(
        `/farms/${farmId}/sales/${saleId}/void`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateSale(queryClient, farmId, saleId);
      toast.success("Sale voided");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to void sale."));
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// MUTATIONS — PAYMENTS
// ─────────────────────────────────────────────────────────────────────────────

export function useRecordPayment(farmId: string, saleId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: RecordSalePaymentInput) => {
      const envelope = await apiClient.post<{
        payment: SalePaymentView;
        sale: SaleView;
      }>(`/farms/${farmId}/sales/${saleId}/payments`, data);
      return envelope.data;
    },
    onSuccess: () => {
      invalidateSale(queryClient, farmId, saleId);
      toast.success("Payment recorded");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to record payment."));
    },
  });
}

export function useVoidPayment(farmId: string, saleId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      paymentId,
      data,
    }: {
      paymentId: string;
      data: VoidRecordInput;
    }) => {
      const envelope = await apiClient.post<SaleView>(
        `/farms/${farmId}/sales/${saleId}/payments/${paymentId}/void`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateSale(queryClient, farmId, saleId);
      toast.success("Payment voided");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to void payment."));
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// MUTATIONS — BUYERS
// ─────────────────────────────────────────────────────────────────────────────

export function useCreateBuyer(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateBuyerInput) => {
      const envelope = await apiClient.post<Buyer>(
        `/farms/${farmId}/sales/buyers`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: salesKeys.buyers(farmId) });
      toast.success("Buyer added");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to add buyer."));
    },
  });
}

export function useUpdateBuyer(farmId: string, buyerId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: UpdateBuyerInput) => {
      const envelope = await apiClient.patch<Buyer>(
        `/farms/${farmId}/sales/buyers/${buyerId}`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: salesKeys.buyers(farmId) });
      queryClient.invalidateQueries({
        queryKey: salesKeys.buyer(farmId, buyerId),
      });
      toast.success("Buyer updated");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to update buyer."));
    },
  });
}

export function useArchiveBuyer(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      buyerId,
      archive,
    }: {
      buyerId: string;
      archive: boolean;
    }) => {
      const envelope = await apiClient.post<Buyer>(
        `/farms/${farmId}/sales/buyers/${buyerId}/${archive ? "archive" : "unarchive"}`,
      );
      return envelope.data;
    },
    onSuccess: (_b, vars) => {
      queryClient.invalidateQueries({ queryKey: salesKeys.buyers(farmId) });
      queryClient.invalidateQueries({
        queryKey: salesKeys.buyer(farmId, vars.buyerId),
      });
      toast.success(vars.archive ? "Buyer archived" : "Buyer restored");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to update buyer."));
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// MUTATIONS — ACKNOWLEDGEMENT
// ─────────────────────────────────────────────────────────────────────────────

export function useRequestAck(farmId: string, saleId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const envelope = await apiClient.post<AckView>(
        `/farms/${farmId}/sales/${saleId}/acknowledgement/request`,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateSale(queryClient, farmId, saleId);
      toast.success("Code sent to the buyer");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to send the code."));
    },
  });
}

export function useConfirmAck(farmId: string, saleId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const envelope = await apiClient.post<AckView>(
        `/farms/${farmId}/sales/${saleId}/acknowledgement/confirm`,
        { code },
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateSale(queryClient, farmId, saleId);
      toast.success("Buyer confirmed the sale");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(error, "Unable to confirm the code."),
      );
    },
  });
}

export function useManualAck(farmId: string, saleId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (note?: string) => {
      const envelope = await apiClient.post<AckView>(
        `/farms/${farmId}/sales/${saleId}/acknowledgement/manual`,
        { note },
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateSale(queryClient, farmId, saleId);
      toast.success("Sale confirmed manually");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(error, "Unable to confirm the sale."),
      );
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// RECEIPT PDF
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Downloads the receipt PDF (generated on request by the server) and triggers
 * a browser save. Uses apiClient.download() (blob, no envelope unwrap).
 */
export async function downloadReceipt(
  farmId: string,
  saleId: string,
  receiptNumber?: string | null,
): Promise<void> {
  try {
    const blob = await apiClient.download(
      `/farms/${farmId}/sales/${saleId}/receipt.pdf`,
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `receipt-${receiptNumber ?? saleId}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    toast.error(
      getMutationErrorMessage(error, "Unable to download the receipt."),
    );
  }
}
