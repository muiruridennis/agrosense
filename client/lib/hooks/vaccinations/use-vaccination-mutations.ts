"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";

function invalidationKeys(farmId: string, flockId: string) {
  return [
    ["vaccinations", farmId, flockId, "schedules"],
    ["vaccinations", farmId, flockId, "records"],
  ];
}

export function useCreateSchedule(flockId: string, onSuccess?: () => void) {
  const { farmId } = useScope();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      vaccineName: string;
      targetDisease?: string;
      scheduledDate: string;
      recommendedAgeWeeks?: number;
      notes?: string;
    }) => {
      const response = await apiClient.post(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/schedules`,
        data,
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Schedule created");
      invalidationKeys(farmId ?? "", flockId).forEach((key) =>
        qc.invalidateQueries({ queryKey: key }),
      );
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not create schedule");
    },
  });
}

export function useCreateRecord(flockId: string, onSuccess?: () => void) {
  const { farmId } = useScope();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      scheduleId?: string;
      vaccineName: string;
      targetDisease?: string;
      vaccinationDate: string;
      route: string;
      birdsVaccinated: number;
      dose?: string;
      batchNumber?: string;
      expiryDate?: string;
      administeredBy?: string;
      notes?: string;
      clientRequestId?: string;
    }) => {
      const response = await apiClient.post(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/records`,
        data,
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Vaccination recorded");
      invalidationKeys(farmId ?? "", flockId).forEach((key) =>
        qc.invalidateQueries({ queryKey: key }),
      );
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not record vaccination");
    },
  });
}

export function useRescheduleSchedule(flockId: string, onSuccess?: () => void) {
  const { farmId } = useScope();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      scheduleId,
      scheduledDate,
      reason,
    }: {
      scheduleId: string;
      scheduledDate: string;
      reason?: string;
    }) => {
      const response = await apiClient.post(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/schedules/${scheduleId}/reschedule`,
        { scheduledDate, reason },
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Schedule rescheduled");
      invalidationKeys(farmId ?? "", flockId).forEach((key) =>
        qc.invalidateQueries({ queryKey: key }),
      );
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not reschedule");
    },
  });
}

export function useCancelSchedule(flockId: string, onSuccess?: () => void) {
  const { farmId } = useScope();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      scheduleId,
      reason,
    }: {
      scheduleId: string;
      reason?: string;
    }) => {
      const response = await apiClient.post(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/schedules/${scheduleId}/cancel`,
        { reason },
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Schedule cancelled");
      invalidationKeys(farmId ?? "", flockId).forEach((key) =>
        qc.invalidateQueries({ queryKey: key }),
      );
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not cancel schedule");
    },
  });
}

export function useMarkMissed(flockId: string, onSuccess?: () => void) {
  const { farmId } = useScope();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ scheduleId }: { scheduleId: string }) => {
      const response = await apiClient.post(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/schedules/${scheduleId}/missed`,
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Schedule marked missed");
      invalidationKeys(farmId ?? "", flockId).forEach((key) =>
        qc.invalidateQueries({ queryKey: key }),
      );
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not mark missed");
    },
  });
}

export function useVoidRecord(flockId: string, onSuccess?: () => void) {
  const { farmId } = useScope();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      recordId,
      reason,
    }: {
      recordId: string;
      reason?: string;
    }) => {
      const url = `/farms/${farmId}/flocks/${flockId}/vaccinations/records/${recordId}${
        reason ? `?reason=${encodeURIComponent(reason)}` : ""
      }`;
      const response = await apiClient.delete(url);
      return response.data;
    },
    onSuccess: () => {
      toast.success("Record voided");
      invalidationKeys(farmId ?? "", flockId).forEach((key) =>
        qc.invalidateQueries({ queryKey: key }),
      );
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not void record");
    },
  });
}