// lib/hooks/useVaccinations.ts
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { apiClient, ApiError } from "@/lib/api/client";
import { farmKeys, flockKeys } from "@/lib/query-keys";

/* ═══════════════════════════════════════════════════════════════
   TYPES — mirrored from the backend DTOs/entities
   ═══════════════════════════════════════════════════════════════ */

export type VaccinationRoute =
  | "drinking_water"
  | "spray"
  | "eye_drop"
  | "injection"
  | "oral"
  | "other";

export type VaccinationStatus =
  | "pending"
  | "completed"
  | "missed"
  | "cancelled";

export interface VaccinationRecord {
  id: string;
  flockId: string;
  scheduleId: string | null;
  vaccineName: string;
  targetDisease: string | null;
  vaccinationDate: string;
  dose: string | null;
  route: VaccinationRoute;
  birdsVaccinated: number;
  batchNumber: string | null;
  expiryDate: string | null;
  administeredBy: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VaccinationSchedule {
  id: string;
  flockId: string;
  vaccineName: string;
  targetDisease: string | null;
  scheduledDate: string;
  recommendedAgeWeeks: number | null;
  status: VaccinationStatus;
  targetBirds: number;
  vaccinatedBirds: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  vaccinationRecords?: VaccinationRecord[];
}

export interface CreateVaccinationRecordInput {
  scheduleId?: string;
  vaccineName: string;
  targetDisease?: string;
  vaccinationDate: string;
  dose?: string;
  route: VaccinationRoute;
  birdsVaccinated: number;
  batchNumber?: string;
  expiryDate?: string;
  administeredBy?: string;
  notes?: string;
}

export interface UpdateVaccinationRecordInput {
  scheduleId?: string | null;
  vaccineName?: string;
  targetDisease?: string | null;
  vaccinationDate?: string;
  dose?: string;
  route?: VaccinationRoute;
  birdsVaccinated?: number;
  batchNumber?: string | null;
  expiryDate?: string | null;
  administeredBy?: string | null;
  notes?: string | null;
}

export interface CreateVaccinationScheduleInput {
  vaccineName: string;
  targetDisease?: string;
  scheduledDate: string;
  recommendedAgeWeeks?: number;
  notes?: string;
  targetBirds?: number;
  vaccinatedBirds?: number;
}

export interface UpdateVaccinationScheduleInput {
  vaccineName?: string;
  targetDisease?: string;
  scheduledDate?: string;
  recommendedAgeWeeks?: number;
  notes?: string;
  status?: VaccinationStatus;
  targetBirds?: number;
  vaccinatedBirds?: number;
}

/* ═══════════════════════════════════════════════════════════════
   QUERY KEYS
   ═══════════════════════════════════════════════════════════════ */

const vaccinationKeys = {
  records: (flockId: string) => ["vaccinations", "records", flockId] as const,
  record: (recordId: string) =>
    ["vaccinations", "records", "detail", recordId] as const,
  schedules: (flockId: string) =>
    ["vaccinations", "schedules", flockId] as const,
  schedule: (scheduleId: string) =>
    ["vaccinations", "schedules", "detail", scheduleId] as const,
  upcoming: (flockId: string, days: number) =>
    ["vaccinations", "schedules", "upcoming", flockId, days] as const,
  overdue: (flockId: string) =>
    ["vaccinations", "schedules", "overdue", flockId] as const,
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  return fallback;
}

/* ═══════════════════════════════════════════════════════════════
   RECORD QUERIES
   ═══════════════════════════════════════════════════════════════ */

export function useVaccinationRecords(farmId: string, flockId: string) {
  return useQuery({
    queryKey: vaccinationKeys.records(flockId),
    queryFn: async () => {
      const envelope = await apiClient.get<VaccinationRecord[]>(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/records`,
      );
      return envelope.data ?? [];
    },
    enabled: !!farmId && !!flockId,
    staleTime: 2 * 60 * 1000,
  });
}

/* ═══════════════════════════════════════════════════════════════
   SCHEDULE QUERIES
   ═══════════════════════════════════════════════════════════════ */

export function useVaccinationSchedules(farmId: string, flockId: string) {
  return useQuery({
    queryKey: vaccinationKeys.schedules(flockId),
    queryFn: async () => {
      const envelope = await apiClient.get<VaccinationSchedule[]>(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/schedules`,
      );
      return envelope.data ?? [];
    },
    enabled: !!farmId && !!flockId,
    staleTime: 2 * 60 * 1000,
  });
}

export function useUpcomingVaccinations(
  farmId: string,
  flockId: string,
  days = 30,
) {
  return useQuery({
    queryKey: vaccinationKeys.upcoming(flockId, days),
    queryFn: async () => {
      const envelope = await apiClient.get<VaccinationSchedule[]>(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/schedules/upcoming`,
        { days },
      );
      return envelope.data ?? [];
    },
    enabled: !!farmId && !!flockId,
    staleTime: 2 * 60 * 1000,
  });
}

export function useOverdueVaccinations(farmId: string, flockId: string) {
  return useQuery({
    queryKey: vaccinationKeys.overdue(flockId),
    queryFn: async () => {
      const envelope = await apiClient.get<VaccinationSchedule[]>(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/schedules/overdue`,
      );
      return envelope.data ?? [];
    },
    enabled: !!farmId && !!flockId,
    staleTime: 60 * 1000,
  });
}

/* ═══════════════════════════════════════════════════════════════
   RECORD MUTATIONS
   ═══════════════════════════════════════════════════════════════ */

export function useCreateVaccinationRecord(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateVaccinationRecordInput) => {
      const envelope = await apiClient.post<VaccinationRecord>(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/records`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.records(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.schedules(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.overdue(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: flockKeys.summary(flockId),
      });
      toast.success("Vaccination recorded");
    },
    onError: (error: unknown) => {
      toast.error(
        getErrorMessage(error, "Unable to record vaccination. Try again."),
      );
    },
  });
}

export function useUpdateVaccinationRecord(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      recordId,
      data,
    }: {
      recordId: string;
      data: UpdateVaccinationRecordInput;
    }) => {
      const envelope = await apiClient.patch<VaccinationRecord>(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/records/${recordId}`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.records(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.schedules(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.overdue(flockId),
      });
      toast.success("Record updated");
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Unable to update record."));
    },
  });
}

export function useDeleteVaccinationRecord(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (recordId: string) => {
      await apiClient.delete(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/records/${recordId}`,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.records(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.schedules(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.overdue(flockId),
      });
      toast.success("Vaccination record deleted");
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Unable to delete record."));
    },
  });
}

/* ═══════════════════════════════════════════════════════════════
   SCHEDULE MUTATIONS
   ═══════════════════════════════════════════════════════════════ */

export function useCreateVaccinationSchedule(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateVaccinationScheduleInput) => {
      const envelope = await apiClient.post<VaccinationSchedule>(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/schedules`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.schedules(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.overdue(flockId),
      });
      toast.success("Vaccination scheduled");
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Unable to schedule vaccination."));
    },
  });
}

export function useUpdateVaccinationSchedule(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      scheduleId,
      data,
    }: {
      scheduleId: string;
      data: UpdateVaccinationScheduleInput;
    }) => {
      const envelope = await apiClient.patch<VaccinationSchedule>(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/schedules/${scheduleId}`,
        data,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.schedules(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.overdue(flockId),
      });
      toast.success("Schedule updated");
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Unable to update schedule."));
    },
  });
}

export function useMarkScheduleMissed(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (scheduleId: string) => {
      const envelope = await apiClient.post<VaccinationSchedule>(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/schedules/${scheduleId}/missed`,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.schedules(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.overdue(flockId),
      });
      toast.success("Marked as missed");
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Unable to mark as missed."));
    },
  });
}

export function useCancelSchedule(farmId: string, flockId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (scheduleId: string) => {
      const envelope = await apiClient.post<VaccinationSchedule>(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/schedules/${scheduleId}/cancel`,
      );
      return envelope.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.schedules(flockId),
      });
      queryClient.invalidateQueries({
        queryKey: vaccinationKeys.overdue(flockId),
      });
      toast.success("Schedule cancelled");
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, "Unable to cancel schedule."));
    },
  });
}