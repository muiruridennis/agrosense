"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, type ApiSuccess } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";

export type AckState = "none" | "pending" | "expired" | "confirmed";
export type AckMethod = "sms_code" | "manual";

export interface AckView {
  state: AckState;
  method: AckMethod | null;
  sentTo: string | null;
  sentAt: string | null;
  expiresAt: string | null;
  confirmedAt: string | null;
  note: string | null;
}

export function useAcknowledgement(entryId: string) {
  const { farmId } = useScope();

  return useQuery<AckView>({
    queryKey: ["finance", "acknowledgement", farmId, entryId],
    queryFn: async () => {
      const envelope = await apiClient.get<ApiSuccess<AckView>>(
        `/farms/${farmId}/finance/revenue/${entryId}/acknowledgement`,
      );
      return envelope.data;
    },
    enabled: Boolean(farmId) && Boolean(entryId),
    staleTime: 10 * 1000,
  });
}

export function useRequestAcknowledgement(entryId: string) {
  const { farmId } = useScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await apiClient.post<AckView>(
        `/farms/${farmId}/finance/revenue/${entryId}/acknowledgement/request`,
      );
      return res.data;
    },
    onSuccess: () => {
      toast.success("Confirmation code sent to the buyer");
      queryClient.invalidateQueries({
        queryKey: ["finance", "acknowledgement", farmId, entryId],
      });
    },
    onError: (error: any) => {
      if (error?.statusCode === 503) {
        toast.error(
          "SMS confirmation is not available yet. Use 'Record signed paper' instead.",
        );
      } else {
        toast.error(error?.message ?? "Could not send confirmation");
      }
    },
  });
}

export function useManualAcknowledgement(entryId: string) {
  const { farmId } = useScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { note?: string }) => {
      const res = await apiClient.post<AckView>(
        `/farms/${farmId}/finance/revenue/${entryId}/acknowledgement/manual`,
        { note: input.note },
      );
      return res.data;
    },
    onSuccess: () => {
      toast.success("Sale marked as confirmed");
      queryClient.invalidateQueries({
        queryKey: ["finance", "acknowledgement", farmId, entryId],
      });
      queryClient.invalidateQueries({
        queryKey: ["finance", "revenue", farmId, entryId],
      });
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not record confirmation");
    },
  });
}
