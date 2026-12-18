"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, ApiError } from "@/lib/api/client";
import { farmKeys, houseKeys, flockKeys, recordKeys } from "@/lib/query-keys";
import {
  CreateFlockInput,
  CreateHouseInput,
  Flock,
  FlockPerformance,
  FlockSummary,
  PoultryHouse,
} from "@/types";
import {
  BirdSaleInput,
  CreateRecordInput,
  FlockRecord,
  UpdateFlockInput,
  UpdateHouseInput,
  UpdateRecordInput,
} from "@/app/dashboard/farms/[farmId]/flocks/types";

function getMutationErrorMessage(
  error: unknown,
  fallback: string,
  context?: string,
): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error && error.name === "NetworkError") {
    return "Network error. Please check your connection.";
  }
  return fallback;
}

// ─────────────────────────────────────────────────────────────────────────────
// HOUSES
// ─────────────────────────────────────────────────────────────────────────────

export function usePoultryHouses(farmId: string) {
  return useQuery({
    queryKey: farmKeys.houses(farmId),
    queryFn: async () => {
      const envelope = await apiClient.get<PoultryHouse[]>(
        `/farms/${farmId}/houses`,
      );
      return envelope.data || [];
    },
    enabled: !!farmId,
    staleTime: 5 * 60 * 1000,
  });
}

export function usePoultryHouse(houseId: string) {
  return useQuery({
    queryKey: houseKeys.detail(houseId),
    queryFn: async () => {
      const envelope = await apiClient.get<PoultryHouse>(`/houses/${houseId}`);
      return envelope.data;
    },
    enabled: !!houseId,
  });
}

export function useCreatePoultryHouse(farmId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateHouseInput) => {
      const envelope = await apiClient.post<PoultryHouse>(
        `/farms/${farmId}/houses`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: farmKeys.houses(farmId) });
      toast.success("Poultry house created successfully");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to create poultry house. Please try again.",
        ),
      );
    },
  });
}

export function useUpdatePoultryHouse(farmId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      houseId,
      data,
    }: {
      houseId: string;
      data: UpdateHouseInput;
    }) => {
      const envelope = await apiClient.patch<PoultryHouse>(
        `/farms/${farmId}/houses/${houseId}`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: farmKeys.houses(farmId) });
      toast.success("Poultry house updated successfully");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to update poultry house. Please try again.",
        ),
      );
    },
  });
}

// CHANGED: now requires farmId. The original had no way to invalidate
// precisely (mutationFn only received houseId) and fell back to a bare
// ["poultry", "houses"] catch-all across every farm. Every caller of
// useDeletePoultryHouse() needs updating to useDeletePoultryHouse(farmId)
// — that's the one breaking change in this migration, done deliberately
// rather than carrying the imprecise invalidation forward.
export function useDeletePoultryHouse(farmId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (houseId: string) => {
      await apiClient.delete(`/farms/${farmId}/houses/${houseId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: farmKeys.houses(farmId) });
      toast.success("Poultry house deleted successfully");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to delete poultry house. Please try again.",
        ),
      );
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// FLOCKS
// ─────────────────────────────────────────────────────────────────────────────

// House-scoped flock list — GET /poultry/houses/:houseId/flocks.
// Uses houseKeys, NOT farmKeys — this is a different resource from
// useFarmFlocks below, even though both return Flock[].
export function useFlocks(houseId: string) {
  return useQuery({
    queryKey: houseKeys.flocks(houseId),
    queryFn: async () => {
      const envelope = await apiClient.get<Flock[]>(
        `/poultry/houses/${houseId}/flocks`,
      );
      return envelope.data || [];
    },
    enabled: !!houseId,
  });
}

/**
 * Get all flocks for a farm (across all houses).
 * Confirmed endpoint (from the actual backend controller list):
 * GET /api/v1/farms/:farmId/flocks — NOT /poultry/flocks. Flock
 * creation is nested under /poultry/houses/:houseId/flocks (see
 * useCreateFlock below), but every other flock operation, including
 * this listing, is not /poultry/-prefixed.
 */
export function useFarmFlocks(farmId: string, status?: string) {
  return useQuery({
    queryKey: [...farmKeys.flocks(farmId), status],
    queryFn: async () => {
      const envelope = await apiClient.get<Flock[]>(`/farms/${farmId}/flocks`, {
        status,
      });
      return envelope.data || [];
    },
    enabled: !!farmId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useFlock(farmId: string, flockId: string) {
  return useQuery({
    queryKey: flockKeys.detail(flockId),
    queryFn: async () => {
      const envelope = await apiClient.get<Flock>(
        `/farms/${farmId}/flocks/${flockId}`,
      );
      return envelope.data;
    },
    enabled: !!farmId && !!flockId,
  });
}

export function useCreateFlock(farmId: string, houseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateFlockInput) => {
      const envelope = await apiClient.post<Flock>(
        `/farms/${farmId}/houses/${houseId}/flocks`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: houseKeys.flocks(houseId) });
      queryClient.invalidateQueries({ queryKey: houseKeys.detail(houseId) });
      // Also the farm-wide list — a flock created via a house affects
      // useFarmFlocks(farmId)'s result too, since it's the same flock
      // viewed from a different scope.
      queryClient.invalidateQueries({ queryKey: farmKeys.flocks(farmId) });
      queryClient.invalidateQueries({
        queryKey: ["onboarding", "farmHasFlocks", farmId],
      });
      toast.success("Flock created successfully");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to create flock. Please try again.",
        ),
      );
    },
  });
}

export function useUpdateFlock(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UpdateFlockInput) => {
      const envelope = await apiClient.patch<Flock>(
        `/farms/${farmId}/flocks/${flockId}`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: flockKeys.detail(flockId) });
      toast.success("Flock updated successfully");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to update flock. Please try again.",
        ),
      );
    },
  });
}

// CHANGED: now requires farmId — same reasoning as useDeletePoultryHouse
// above. The original's ["poultry","flocks"]/["poultry","houses"]
// catch-alls are replaced with a precise farm-scoped invalidation.
// mutationFn only receives flockId, not houseId, so the house-scoped
// houseKeys.flocks(houseId) still can't be targeted precisely here —
// that's an inherited limitation, not a regression from this migration.
export function useDeleteFlock(farmId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (flockId: string) => {
      await apiClient.delete(`/farms/${farmId}/flocks/${flockId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: farmKeys.flocks(farmId) });
      queryClient.invalidateQueries({ queryKey: farmKeys.houses(farmId) });
      toast.success("Flock deleted successfully");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to delete flock. Please try again.",
        ),
      );
    },
  });
}
export function useUpdateFlockStage(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (stage: string) => {
      const envelope = await apiClient.patch(
        `/farms/${farmId}/flocks/${flockId}/stage`,
        { stage },
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: farmKeys.flocks(farmId),
      });
      queryClient.invalidateQueries({
        queryKey: flockKeys.detail(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: flockKeys.summary(flockId),
      });
      toast.success("Flock stage updated");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to update stage. Please try again.",
        ),
      );
    },
  });
}

/**
 * Suspend a flock (pause operations without closing).
 *
 * Backend: POST /farms/:farmId/flocks/:flockId/suspend
 */
export function useSuspendFlock(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const envelope = await apiClient.post(
        `/farms/${farmId}/flocks/${flockId}/suspend`,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: farmKeys.flocks(farmId),
      });
      queryClient.invalidateQueries({
        queryKey: flockKeys.detail(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: flockKeys.summary(flockId),
      });
      toast.success("Flock suspended");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to suspend flock. Please try again.",
        ),
      );
    },
  });
}

/**
 * Reactivate a suspended flock.
 *
 * Backend: POST /farms/:farmId/flocks/:flockId/reactivate
 */
export function useReactivateFlock(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const envelope = await apiClient.post(
        `/farms/${farmId}/flocks/${flockId}/reactivate`,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: farmKeys.flocks(farmId),
      });
      queryClient.invalidateQueries({
        queryKey: flockKeys.detail(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: flockKeys.summary(flockId),
      });
      toast.success("Flock reactivated");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to reactivate flock. Please try again.",
        ),
      );
    },
  });
}

export function useCloseFlock(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const envelope = await apiClient.patch<{
        flock: Flock;
        closureReport: any;
      }>(`/farms/${farmId}/flocks/${flockId}/close`);
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: flockKeys.detail(flockId) });
      queryClient.invalidateQueries({ queryKey: flockKeys.summary(flockId) });
      queryClient.invalidateQueries({
        queryKey: flockKeys.performance(flockId),
      });
      toast.success("Flock closed successfully");
    },

    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to close flock. Please try again.",
        ),
      );
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// FLOCK SUMMARY & ANALYTICS
// ─────────────────────────────────────────────────────────────────────────────

export function useFlockSummary(farmId: string, flockId: string) {
  return useQuery({
    queryKey: flockKeys.summary(flockId),
    queryFn: async () => {
      const envelope = await apiClient.get<FlockSummary>(
        `/farms/${farmId}/flocks/${flockId}/summary`,
      );
      return envelope.data;
    },
    enabled: !!farmId && !!flockId,
    staleTime: 2 * 60 * 1000,
  });
}

export function useFlockPerformance(farmId: string, flockId: string) {
  return useQuery({
    queryKey: flockKeys.performance(flockId),
    queryFn: async () => {
      const envelope = await apiClient.get<FlockPerformance>(
        `/farms/${farmId}/poultry/flocks/${flockId}/performance`,
      );
      return envelope.data;
    },
    enabled: !!farmId && !!flockId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useFlockForecast(farmId: string, flockId: string) {
  return useQuery({
    queryKey: flockKeys.forecast(flockId),
    queryFn: async () => {
      const envelope = await apiClient.get<any>(
        `/farms/${farmId}/poultry/flocks/${flockId}/forecast`,
      );
      return envelope.data;
    },
    enabled: !!farmId && !!flockId,
    staleTime: 10 * 60 * 1000,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// RECORDS
// ─────────────────────────────────────────────────────────────────────────────
export function useFlockRecords(farmId: string, flockId: string, limit = 100) {
  return useQuery({
    queryKey: [...flockKeys.records(flockId), limit],

    queryFn: async () => {
      const envelope = await apiClient.get<{
        records: FlockRecord[];
        total: number;
      }>(`/farms/${farmId}/flocks/${flockId}/records`, {
        params: { limit },
      });

      return envelope.data ?? [];
    },

    enabled: !!farmId && !!flockId,
    staleTime: 2 * 60 * 1000,
  });
}

export function useTodayRecord(farmId: string, flockId: string) {
  return useQuery({
    queryKey: flockKeys.todayRecord(flockId),
    queryFn: async () => {
      const envelope = await apiClient.get<{
        exists: boolean;
        record: FlockRecord | null;
        status: string | null;
      }>(`/farms/${farmId}/flocks/${flockId}/records/today`);
      return envelope.data;
    },
    enabled: !!farmId && !!flockId,
    staleTime: 60 * 1000,
  });
}

export function usePendingReviewRecords(
  farmId: string,
  flockId: string,
  page = 1,
  limit = 30,
) {
  return useQuery({
    queryKey: [...flockKeys.pendingReview(flockId), page, limit],
    queryFn: async () => {
      const envelope = await apiClient.get<{
        records: FlockRecord[];
        total: number;
      }>(`/farms/${farmId}/flocks/${flockId}/records/pending-review`, {
        page,
        limit,
      });
      return envelope.data;
    },
    enabled: !!farmId && !!flockId,
  });
}

export function useFlockRecord(recordId: string) {
  return useQuery({
    queryKey: recordKeys.detail(recordId),
    queryFn: async () => {
      const envelope = await apiClient.get<FlockRecord>(
        `/poultry/records/${recordId}`,
      );
      return envelope.data;
    },
    enabled: !!recordId,
  });
}

export function useSubmitFlockRecord(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateRecordInput) => {
      const envelope = await apiClient.post<FlockRecord>(
        `/farms/${farmId}/flocks/${flockId}/records`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: flockKeys.records(flockId) });
      queryClient.invalidateQueries({ queryKey: flockKeys.detail(flockId) });
      queryClient.invalidateQueries({
        queryKey: flockKeys.todayRecord(flockId),
      });
      queryClient.invalidateQueries({ queryKey: flockKeys.summary(flockId) });
      toast.success("Record submitted successfully");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to submit record. Please try again.",
        ),
      );
    },
  });
}

export function useUpdateFlockRecord(farmId: string, recordId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      recordId,
      data,
    }: {
      recordId: string;
      data: UpdateRecordInput;
    }) => {
      const envelope = await apiClient.patch<FlockRecord>(
        `/farms/${farmId}/records/${recordId}`,
        data,
      );
      return envelope.data;
    },
    onSuccess: (updatedRecord) => {
      queryClient.invalidateQueries({
        queryKey: recordKeys.detail(recordId),
      });
      if (updatedRecord?.flockId) {
        queryClient.invalidateQueries({
          queryKey: flockKeys.records(updatedRecord.flockId),
        });
        queryClient.invalidateQueries({
          queryKey: flockKeys.pendingReview(updatedRecord.flockId),
        });
      }
      // The backend resets flagged → draft on edit. Tell the user
      // so the status change doesn't surprise them.
      if (updatedRecord?.status === "draft") {
        toast.success("Record updated and reset to draft");
      } else {
        toast.success("Record updated");
      }
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to update record. Please try again.",
        ),
      );
    },
  });
}

/* ═══════════════════════════════════════════════════════════════
   RECORD WORKFLOW
   The submit / review / delete mutations all need flockId so the
   flock's record list refreshes on success. Without it, the
   user submits a draft and the list still shows the old status.
   ═══════════════════════════════════════════════════════════════ */

export function useSubmitRecord(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (recordId: string) => {
      const envelope = await apiClient.patch<FlockRecord>(
        `/farms/${farmId}/records/${recordId}/submit`,
      );
      return envelope.data;
    },
    onSuccess: (_, recordId) => {
      queryClient.invalidateQueries({
        queryKey: flockKeys.records(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: flockKeys.todayRecord(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: recordKeys.detail(recordId),
      });
      queryClient.invalidateQueries({
        queryKey: flockKeys.pendingReview(flockId),
      });
      toast.success("Record submitted for review");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to submit record. Please try again.",
        ),
      );
    },
  });
}

export function useReviewRecord(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    // Accept the existing client shape (status/reviewNote) but translate
    // to the server DTO expected by ReviewRecordDto: { decision, note }
    mutationFn: async ({
      recordId,
      data,
    }: {
      recordId: string;
      data: {
        status: "approved" | "flagged";
        reviewNote?: string;
      };
    }) => {
      const payload: any = {};
      if (data.status === "approved") {
        payload.decision = "approve"; // server expects 'approve'
      } else if (data.status === "flagged") {
        payload.decision = "flag"; // server expects 'flag'
        payload.note = data.reviewNote;
      }

      const envelope = await apiClient.patch<FlockRecord>(
        `/farms/${farmId}/flocks/${flockId}/records/${recordId}/review`,
        payload,
      );
      return envelope.data;
    },
    onSuccess: (_, { recordId, data }) => {
      queryClient.invalidateQueries({
        queryKey: flockKeys.records(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: recordKeys.detail(recordId),
      });
      queryClient.invalidateQueries({
        queryKey: flockKeys.pendingReview(flockId),
      });
      // Show a contextual message depending on the client-side action
      try {
        const status = data?.status;
        if (status === "approved") {
          toast.success("Record approved");
        } else if (status === "flagged") {
          toast.success("Record flagged — worker notified");
        } else {
          toast.success("Record reviewed");
        }
      } catch {
        toast.success("Record reviewed");
      }
    },
    onError: (error: unknown) => {
      console.error("Error reviewing record:", error);
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to review record. Please try again.",
        ),
      );
    },
  });
}

export function useDeleteFlockRecord(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (recordId: string) => {
      await apiClient.delete(
        `/farms/${farmId}/flocks/${flockId}/records/${recordId}`,
      );
    },
    onSuccess: (_, recordId) => {
      queryClient.invalidateQueries({
        queryKey: flockKeys.records(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: flockKeys.todayRecord(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: recordKeys.detail(recordId),
      });
      queryClient.invalidateQueries({
        queryKey: flockKeys.pendingReview(flockId),
      });
      toast.success("Record deleted");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to delete record. Please try again.",
        ),
      );
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// SALES
// ─────────────────────────────────────────────────────────────────────────────

export function useRecordBirdSale(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: BirdSaleInput) => {
      const envelope = await apiClient.post<Flock>(
        `/farms/${farmId}/flocks/${flockId}/sales`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: flockKeys.detail(flockId) });
      queryClient.invalidateQueries({ queryKey: flockKeys.records(flockId) });
      queryClient.invalidateQueries({ queryKey: flockKeys.summary(flockId) });
      toast.success("Sale recorded successfully");
    },
    onError: (error: unknown) => {
      toast.error(
        getMutationErrorMessage(
          error,
          "Unable to record sale. Please try again.",
        ),
      );
    },
  });
}
