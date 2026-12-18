// lib/hooks/useInsightActions.ts
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, ApiError } from "@/lib/api/client";
import { insightKeys } from "@/lib/query-keys";
import type { ApiEnvelope, InsightDto } from "@/lib/types/insight";

type Action = "acknowledge" | "dismiss" | "resolve";

/** Farmer-facing success messages. */
const ACTION_TOAST: Record<Action, string> = {
  acknowledge: "You'll see this again in 7 days.",
  dismiss: "Marked as not real. Comes back in 14 days if it recurs.",
  resolve: "Resolved.",
};

const ACTION_ERROR: Record<Action, string> = {
  acknowledge: "Unable to save. Please try again.",
  dismiss: "Unable to save. Please try again.",
  resolve: "Unable to save. Please try again.",
};

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.name === "NetworkError") {
    return "Network error. Please check your connection.";
  }
  return fallback;
}

interface ActionInput {
  farmId: string;
  flockId: string;
  insightId: string;
  note?: string;
}

function useInsightAction(action: Action) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      farmId,
      flockId,
      insightId,
      note,
    }: ActionInput): Promise<InsightDto> => {
      const envelope = await apiClient.patch<ApiEnvelope<InsightDto>["data"]>(
        `/farms/${farmId}/flocks/${flockId}/insights/${insightId}/${action}`,
        note ? { note } : undefined,
      );
      return envelope.data;
    },
    onSuccess: (_data, { farmId }) => {
      queryClient.invalidateQueries({
        queryKey: insightKeys.farm(farmId),
      });
      toast.success(ACTION_TOAST[action]);
    },
    onError: (error) => {
      toast.error(errorMessage(error, ACTION_ERROR[action]));
    },
  });
}

export function useAcknowledgeInsight() {
  return useInsightAction("acknowledge");
}

export function useDismissInsight() {
  return useInsightAction("dismiss");
}

export function useResolveInsight() {
  return useInsightAction("resolve");
}
