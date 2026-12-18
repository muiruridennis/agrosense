"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import type {
  CreateFarmInput,
  UpdateFarmInput,
} from "../../app/dashboard/farms/types";
import { Farm } from "@/types";

const QUERY_KEY = ["farms"] as const;

export function useFarms() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const res = await apiClient.get<any[]>("/users/me/farms");
      const memberships = Array.isArray(res.data) ? res.data : [];

      // Transform the membership list to farm objects with role info
      const farms = memberships
        .map((m) => {
          if (m?.farm) return m.farm as Farm;
          if (m?.id && m?.name) return m as Farm;
          return null;
        })
        .filter(Boolean) as Farm[];

      return farms;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useFarm(id: string) {
  return useQuery({
    queryKey: [...QUERY_KEY, id],
    queryFn: async () => {
      const res = await apiClient.get<Farm>(`/farms/${id}`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useCreateFarm() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateFarmInput) => {
      const res = await apiClient.post<Farm>("/farms", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      toast.success("Farm created successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message ?? "Failed to create farm");
    },
  });
}

export function useUpdateFarm() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateFarmInput }) => {
      const res = await apiClient.patch<Farm>(`/farms/${id}`, data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      toast.success("Farm updated successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message ?? "Failed to update farm");
    },
  });
}

export function useDeleteFarm() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/farms/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      toast.success("Farm deleted successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message ?? "Failed to delete farm");
    },
  });
}
