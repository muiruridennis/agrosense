"use client";

// lib/hooks/useFlockDailyRecords.ts
//
// Data layer for a flock's daily records. Every URL here is a route that
// exists on the API:
//
//   GET    /farms/:farmId/flock-records?flockId=…        paginated list
//   GET    /farms/:farmId/flocks/:flockId/records/coverage
//   GET    /farms/:farmId/flocks/:flockId/records/:id
//   POST   /farms/:farmId/flocks/:flockId/records
//   PATCH  /farms/:farmId/flocks/:flockId/records/:id
//   PATCH  /farms/:farmId/flocks/:flockId/records/:id/submit
//   PATCH  /farms/:farmId/flocks/:flockId/records/:id/review
//          (approving posts the record's stock lines to inventory and Finance;
//          a stock shortage rejects the approval with a 400)
//   DELETE /farms/:farmId/flocks/:flockId/records/:id
//
// (The record hooks in usePoultry.ts call /farms/:farmId/records/…, which has
// no flockId segment, plus a /records/today route that doesn't exist.)

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, ApiError, type ApiSuccess } from "@/lib/api/client";
import { flockKeys, inventoryKeys, recordKeys } from "@/lib/query-keys";
import type {
  CreateRecordPayload,
  FarmFlockRecordsPayload,
  FlockDailyRecord,
  RecordCoverage,
  RecordStatus,
  UpdateRecordPayload,
} from "@/types/flock-records";

const recordsUrl = (farmId: string, flockId: string) =>
  `/farms/${farmId}/flocks/${flockId}/records`;

export function recordErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.name === "NetworkError") {
    return "Network error. Please check your connection.";
  }
  return fallback;
}

const isNotFound = (error: unknown) =>
  error instanceof ApiError && error.statusCode === 404;

/* ═══════════════════════════════════════════════════════════════════════
   QUERIES
   Every key starts with flockKeys.records(flockId), so one prefix
   invalidation refreshes lists, coverage and details together.
   ═══════════════════════════════════════════════════════════════════════ */

export interface RecordsPageFilters {
  status?: RecordStatus | "all";
  /** Inclusive, YYYY-MM-DD */
  from?: string;
  /** Inclusive, YYYY-MM-DD */
  to?: string;
  page: number;
  limit: number;
  order?: "asc" | "desc";
}

export function useFlockRecordsPage(
  farmId: string,
  flockId: string,
  filters: RecordsPageFilters,
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: [...flockKeys.records(flockId), "page", filters],
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccess<FarmFlockRecordsPayload>>(
        `/farms/${farmId}/flock-records`,
        {
          flockId,
          status: filters.status === "all" ? undefined : filters.status,
          from: filters.from,
          to: filters.to,
          page: filters.page,
          limit: filters.limit,
          order: filters.order ?? "desc",
        },
      );
      return res.data;
    },
    enabled: (options.enabled ?? true) && !!farmId && !!flockId,
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });
}

/** One record by id, with `capabilities` for the current user. */
export function useDailyRecord(
  farmId: string,
  flockId: string,
  recordId?: string | null,
) {
  return useQuery({
    queryKey: [...flockKeys.records(flockId), "detail", recordId],
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccess<FlockDailyRecord>>(
        `${recordsUrl(farmId, flockId)}/${recordId}`,
      );
      return res.data;
    },
    enabled: !!farmId && !!flockId && !!recordId,
    retry: (count, error) => !isNotFound(error) && count < 2,
  });
}

/**
 * The record for one specific day, or null. There is at most one per flock
 * per day, so this answers "does today already have a record?" and powers
 * the "a record already exists for this day" notice on the form.
 */
export function useRecordOnDate(
  farmId: string,
  flockId: string,
  day: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [...flockKeys.records(flockId), "on-date", day],
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccess<FarmFlockRecordsPayload>>(
        `/farms/${farmId}/flock-records`,
        { flockId, from: day, to: day, page: 1, limit: 1 },
      );
      return res.data.data[0] ?? null;
    },
    enabled: enabled && !!farmId && !!flockId && !!day,
    staleTime: 15 * 1000,
  });
}

export function useRecordCoverage(
  farmId: string,
  flockId: string,
  from: string,
  to: string,
  enabled = true,
) {
  return useQuery({
    queryKey: [...flockKeys.records(flockId), "coverage", from, to],
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccess<RecordCoverage>>(
        `${recordsUrl(farmId, flockId)}/coverage`,
        { from, to },
      );
      return res.data;
    },
    enabled: enabled && !!farmId && !!flockId,
    staleTime: 60 * 1000,
  });
}

/* ═══════════════════════════════════════════════════════════════════════
   CACHE
   Approving or deleting a record changes the flock's live population, so
   the flock detail and summary refresh along with the record lists. It can
   also post or reverse a stock deduction, so inventory levels refresh too.
   ═══════════════════════════════════════════════════════════════════════ */

function useRefreshRecords(farmId: string, flockId: string) {
  const queryClient = useQueryClient();
  return (recordId?: string) => {
    queryClient.invalidateQueries({ queryKey: [...inventoryKeys.all, farmId] });
    queryClient.invalidateQueries({ queryKey: flockKeys.records(flockId) });
    queryClient.invalidateQueries({ queryKey: flockKeys.detail(flockId) });
    queryClient.invalidateQueries({ queryKey: flockKeys.summary(flockId) });
    queryClient.invalidateQueries({ queryKey: flockKeys.todayRecord(flockId) });
    queryClient.invalidateQueries({
      queryKey: flockKeys.pendingReview(flockId),
    });
    if (recordId) {
      queryClient.invalidateQueries({ queryKey: recordKeys.detail(recordId) });
    }
  };
}

/* ═══════════════════════════════════════════════════════════════════════
   MUTATIONS
   create/update DON'T toast on error: the form shows server errors next to
   the field they belong to. The rest toast their own errors.
   ═══════════════════════════════════════════════════════════════════════ */

export function useCreateDailyRecord(farmId: string, flockId: string) {
  const refresh = useRefreshRecords(farmId, flockId);

  return useMutation({
    mutationFn: async (data: CreateRecordPayload) => {
      const res = await apiClient.post<FlockDailyRecord>(
        recordsUrl(farmId, flockId),
        data,
      );
      return res.data;
    },
    onSuccess: (record) => {
      refresh(record?.id);
      toast.success(
        record?.status === "submitted"
          ? "Record submitted for review"
          : "Draft saved",
      );
    },
  });
}

export function useUpdateDailyRecord(farmId: string, flockId: string) {
  const refresh = useRefreshRecords(farmId, flockId);

  return useMutation({
    mutationFn: async ({
      recordId,
      data,
    }: {
      recordId: string;
      data: UpdateRecordPayload;
    }) => {
      const res = await apiClient.patch<FlockDailyRecord>(
        `${recordsUrl(farmId, flockId)}/${recordId}`,
        data,
      );
      return res.data;
    },
    onSuccess: (record, { recordId }) => {
      refresh(recordId);
      toast.success(
        record?.status === "submitted"
          ? "Saved and submitted for review"
          : record?.status === "draft"
            ? "Draft saved"
            : "Record updated",
      );
    },
  });
}

export function useSubmitDailyRecord(farmId: string, flockId: string) {
  const refresh = useRefreshRecords(farmId, flockId);

  return useMutation({
    mutationFn: async (recordId: string) => {
      const res = await apiClient.patch<FlockDailyRecord>(
        `${recordsUrl(farmId, flockId)}/${recordId}/submit`,
      );
      return res.data;
    },
    onSuccess: (_record, recordId) => {
      refresh(recordId);
      toast.success("Record submitted for review");
    },
    onError: (error) => {
      toast.error(recordErrorMessage(error, "Unable to submit record."));
    },
  });
}

export type ReviewDecision = "approve" | "flag";

export function useReviewDailyRecord(farmId: string, flockId: string) {
  const refresh = useRefreshRecords(farmId, flockId);

  return useMutation({
    mutationFn: async ({
      recordId,
      decision,
      note,
    }: {
      recordId: string;
      decision: ReviewDecision;
      /** Required by the API when flagging; rejected when approving. */
      note?: string;
    }) => {
      const res = await apiClient.patch<FlockDailyRecord>(
        `${recordsUrl(farmId, flockId)}/${recordId}/review`,
        decision === "flag" ? { decision, note } : { decision },
      );
      return res.data;
    },
    onSuccess: (_record, { recordId, decision }) => {
      refresh(recordId);
      toast.success(
        decision === "approve"
          ? "Record approved"
          : "Record flagged — sent back for correction",
      );
    },
    // No error toast: approving can be refused for a stock shortage, and the
    // review panel shows that message beside the buttons so it can be acted on.
  });
}

export function useDeleteDailyRecord(farmId: string, flockId: string) {
  const refresh = useRefreshRecords(farmId, flockId);

  return useMutation({
    mutationFn: async (recordId: string) => {
      await apiClient.delete(`${recordsUrl(farmId, flockId)}/${recordId}`);
    },
    onSuccess: (_void, recordId) => {
      refresh(recordId);
      toast.success("Record deleted");
    },
    onError: (error) => {
      toast.error(recordErrorMessage(error, "Unable to delete record."));
    },
  });
}