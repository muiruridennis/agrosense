"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";

export function useUpdateFarmSettings() {
  const queryClient = useQueryClient();
  const { farmId } = useScope();

  return useMutation({
    mutationFn: async (data: {
      name?: string;
      description?: string;
      region?: string;
      subRegion?: string;
      areaHectares?: number;
    }) => {
      const response = await apiClient.patch(
        `/farms/${farmId}/settings`,
        data,
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Farm settings updated");
      queryClient.invalidateQueries({ queryKey: ["settings", "farm", farmId] });
      queryClient.invalidateQueries({ queryKey: ["farms", farmId] });
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not update farm settings");
    },
  });
}