"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";

export function useDeleteFarm(farmId: string) {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async (data: { confirmation: string }) => {
      // Backend expects `?confirm=<name>` as a query param, OR body with confirmation.
      // Adjust to match your FarmsController.delete() signature.
      const response = await apiClient.delete(
        `/farms/${farmId}?confirm=${encodeURIComponent(data.confirmation)}`,
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Farm deleted");
      queryClient.invalidateQueries({ queryKey: ["farms"] });
      router.push("/dashboard/farms");
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not delete farm");
    },
  });
}
