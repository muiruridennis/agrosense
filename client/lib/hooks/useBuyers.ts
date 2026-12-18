"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";

export interface Buyer {
  id: string;
  farmId: string;
  name: string;
  phoneNumber: string;
  alternatePhone: string | null;
  idNumber: string | null;
  location: string | null;
  notes: string | null;
  createdBy: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BuyerListResponse {
  items: Buyer[];
  total: number;
}

export function useBuyers(search: string) {
  const { farmId } = useScope();

  return useQuery<BuyerListResponse>({
    queryKey: ["finance", "buyers", farmId, search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      params.set("limit", "20");
      const res = await apiClient.get<BuyerListResponse>(
        `/farms/${farmId}/finance/buyers?${params.toString()}`,
      );
      return res.data;
    },
    enabled: Boolean(farmId),
    staleTime: 30 * 1000,
  });
}

export interface CreateBuyerInput {
  name: string;
  phoneNumber: string;
  alternatePhone?: string;
  idNumber?: string;
  location?: string;
  notes?: string;
}

export function useCreateBuyer() {
  const { farmId } = useScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateBuyerInput) => {
      const res = await apiClient.post<Buyer>(
        `/farms/${farmId}/finance/buyers`,
        input,
      );
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["finance", "buyers", farmId] });
    },
    onError: (error: any) => {
      // Backend returns { message, existingBuyerId } on 409
      const existingId = error?.response?.data?.existingBuyerId;
      if (existingId) {
        toast.error("A buyer with this phone already exists. Pick them instead.");
      } else {
        toast.error(error?.message ?? "Could not create buyer");
      }
    },
  });
}