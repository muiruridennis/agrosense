// lib/hooks/useDispatch.ts
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, ApiError } from "@/lib/api/client";
import { dispatchKeys } from "@/lib/query-keys";

import type {
  CancelDispatchInput,
  CreateDispatchInput,
  DispatchAuditEntry,
  DispatchFilters,
  DispatchListResult,
  DispatchView,
  ReceiptInput,
  UpdateDispatchInput,
  VoidDispatchInput,
} from "@/types/dispatch";

function getMutationErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.name === "NetworkError") {
    return "Network error. Please check your connection.";
  }
  return fallback;
}

// ── Queries ──────────────────────────────────────────────────────────────────

export function useDispatches(farmId: string, filters: DispatchFilters) {
  return useQuery({
    queryKey: dispatchKeys.listFiltered(farmId, filters as unknown as Record<string, unknown>),
    queryFn: async () => {
      const envelope = await apiClient.get<DispatchListResult>(
        `/farms/${farmId}/dispatches`,
        filters as unknown as Record<string, unknown>,
      );
      return envelope.data ?? { items: [], total: 0 };
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}

export function useDispatch(farmId: string, dispatchId: string) {
  return useQuery({
    queryKey: dispatchKeys.detail(farmId, dispatchId),
    queryFn: async () => {
      const envelope = await apiClient.get<DispatchView>(
        `/farms/${farmId}/dispatches/${dispatchId}`,
      );
      return envelope.data;
    },
    enabled: !!farmId && !!dispatchId,
  });
}

export function useDispatchHistory(farmId: string, dispatchId: string, enabled = true) {
  return useQuery({
    queryKey: dispatchKeys.history(farmId, dispatchId),
    queryFn: async () => {
      const envelope = await apiClient.get<DispatchAuditEntry[]>(
        `/farms/${farmId}/dispatches/${dispatchId}/history`,
      );
      return envelope.data ?? [];
    },
    enabled: !!farmId && !!dispatchId && enabled,
    staleTime: 15 * 1000,
  });
}

// ── Invalidation ─────────────────────────────────────────────────────────────

function invalidateDispatchLists(
  queryClient: ReturnType<typeof useQueryClient>,
  farmId: string,
) {
  queryClient.invalidateQueries({ queryKey: dispatchKeys.list(farmId) });
}

function invalidateDispatch(
  queryClient: ReturnType<typeof useQueryClient>,
  farmId: string,
  dispatchId: string,
) {
  queryClient.invalidateQueries({ queryKey: dispatchKeys.list(farmId) });
  queryClient.invalidateQueries({ queryKey: dispatchKeys.detail(farmId, dispatchId) });
  queryClient.invalidateQueries({ queryKey: dispatchKeys.history(farmId, dispatchId) });
}

// ── Mutations ────────────────────────────────────────────────────────────────

export function useCreateDispatch(farmId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Omit<CreateDispatchInput, "farmId" | "actorId">) => {
      const envelope = await apiClient.post<DispatchView>(
        `/farms/${farmId}/dispatches`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateDispatchLists(queryClient, farmId);
      toast.success("Dispatch drafted");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to draft dispatch."));
    },
  });
}

export function useUpdateDispatch(farmId: string, dispatchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: UpdateDispatchInput) => {
      const envelope = await apiClient.patch<DispatchView>(
        `/farms/${farmId}/dispatches/${dispatchId}`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateDispatch(queryClient, farmId, dispatchId);
      toast.success("Dispatch updated");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to update dispatch."));
    },
  });
}

export function useMarkReady(farmId: string, dispatchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const envelope = await apiClient.post<DispatchView>(
        `/farms/${farmId}/dispatches/${dispatchId}/ready`,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateDispatch(queryClient, farmId, dispatchId);
      toast.success("Dispatch marked ready");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to mark ready."));
    },
  });
}

export function useAuthorizeDispatch(farmId: string, dispatchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const envelope = await apiClient.post<DispatchView>(
        `/farms/${farmId}/dispatches/${dispatchId}/authorize`,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateDispatch(queryClient, farmId, dispatchId);
      toast.success("Dispatch authorized");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to authorize dispatch."));
    },
  });
}

export function useReleaseDispatch(farmId: string, dispatchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const envelope = await apiClient.post<DispatchView>(
        `/farms/${farmId}/dispatches/${dispatchId}/dispatch`,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateDispatch(queryClient, farmId, dispatchId);
      // Stock changed: inventory views are stale too.
      queryClient.invalidateQueries({ queryKey: ["inventory", farmId] });
      toast.success("Dispatch released");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to release dispatch."));
    },
  });
}

export function useCancelDispatch(farmId: string, dispatchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CancelDispatchInput) => {
      const envelope = await apiClient.post<DispatchView>(
        `/farms/${farmId}/dispatches/${dispatchId}/cancel`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateDispatch(queryClient, farmId, dispatchId);
      toast.success("Dispatch cancelled");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to cancel dispatch."));
    },
  });
}

export function useVoidDispatch(farmId: string, dispatchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: VoidDispatchInput) => {
      const envelope = await apiClient.post<DispatchView>(
        `/farms/${farmId}/dispatches/${dispatchId}/void`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateDispatch(queryClient, farmId, dispatchId);
      queryClient.invalidateQueries({ queryKey: ["inventory", farmId] });
      toast.success("Dispatch voided");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to void dispatch."));
    },
  });
}

export function useConfirmReceipt(farmId: string, dispatchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: ReceiptInput) => {
      const envelope = await apiClient.post<DispatchView>(
        `/farms/${farmId}/dispatches/${dispatchId}/receipt`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateDispatch(queryClient, farmId, dispatchId);
      toast.success("Receipt confirmed");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to confirm receipt."));
    },
  });
}

export function useDisputeReceipt(farmId: string, dispatchId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: ReceiptInput) => {
      const envelope = await apiClient.post<DispatchView>(
        `/farms/${farmId}/dispatches/${dispatchId}/dispute`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      invalidateDispatch(queryClient, farmId, dispatchId);
      toast.success("Receipt disputed");
    },
    onError: (error: unknown) => {
      toast.error(getMutationErrorMessage(error, "Unable to dispute receipt."));
    },
  });
}