"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";

export interface PendingOwnershipOffer {
  id: string;
  farmId: string;
  status: "pending";
  expiresAt: string;
  toUserId: string;
  toPhone: string;
  toName: string | null;
}

/**
 * Returns the current pending ownership offer for a farm, if one exists.
 * Backend returns null when there's no open offer.
 */
export function usePendingOwnershipOffer(farmId: string) {
  return useQuery<PendingOwnershipOffer | null>({
    queryKey: ["ownership", "farm", farmId, "pending"],
    queryFn: async () => {
      const response = await apiClient.get<PendingOwnershipOffer | null>(
        `/farms/${farmId}/ownership/pending`,
      );
      return response.data;
    },
    enabled: Boolean(farmId),
    staleTime: 30 * 1000,
  });
}

export function useOfferOwnership(farmId: string, onSuccess?: () => void) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { phone: string; password: string }) => {
      const response = await apiClient.post(
        `/farms/${farmId}/ownership/offer`,
        data,
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Ownership offer sent. The recipient has 72 hours to accept.");
      queryClient.invalidateQueries({
        queryKey: ["ownership", "farm", farmId, "pending"],
      });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not send ownership offer");
    },
  });
}

export function useCancelOwnershipOffer(farmId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (transferId: string) => {
      await apiClient.delete(
        `/farms/${farmId}/ownership/${transferId}`,
      );
    },
    onSuccess: () => {
      toast.success("Ownership offer cancelled");
      queryClient.invalidateQueries({
        queryKey: ["ownership", "farm", farmId, "pending"],
      });
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not cancel offer");
    },
  });
}