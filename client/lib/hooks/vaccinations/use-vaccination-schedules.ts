"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useScope } from "@/lib/hooks/useScope";

export type VaccinationStatus = "pending" | "completed" | "missed" | "cancelled";

export interface VaccinationSchedule {
  id: string;
  flockId: string;
  vaccineName: string;
  vaccineKey: string | null;
  targetDisease: string | null;
  scheduledDate: string;
  recommendedAgeWeeks: number | null;
  status: VaccinationStatus;
  targetBirds: number;
  vaccinatedBirds: number;
  notes: string | null;
  createdById: string | null;
  autoCreated: boolean;
  missedAt: string | null;
  missedById: string | null;
  reopenedAt: string | null;
  completedLate: boolean;
  cancelledAt: string | null;
  cancelledById: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  vaccinationRecords?: VaccinationRecord[];
}

export interface VaccinationRecord {
  id: string;
  flockId: string;
  scheduleId: string | null;
  vaccineName: string;
  targetDisease: string | null;
  vaccinationDate: string;
  dose: string | null;
  route: string;
  birdsVaccinated: number;
  batchNumber: string | null;
  expiryDate: string | null;
  administeredBy: string | null;
  notes: string | null;
  recordedById: string | null;
  voidedAt: string | null;
  voidedById: string | null;
  voidReason: string | null;
  createdAt: string;
}

export function useVaccinationSchedules(flockId: string) {
  const { farmId } = useScope();

  return useQuery<VaccinationSchedule[]>({
    queryKey: ["vaccinations", farmId, flockId, "schedules"],
    queryFn: async () => {
      const response = await apiClient.get<VaccinationSchedule[]>(
        `/farms/${farmId}/flocks/${flockId}/vaccinations/schedules`,
      );
      return response.data;
    },
    enabled: Boolean(farmId) && Boolean(flockId),
    staleTime: 30 * 1000,
  });
}