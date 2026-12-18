// lib/hooks/useSelectedFarm.ts
import { useMemo } from "react";
import { useFarms } from "./useFarms";
import { useOnboardingStore } from "@/stores/onboarding-store";

export function useSelectedFarm() {
  const { data: farms, isLoading: farmsLoading } = useFarms();
  const { storedFarmId, setStoredFarmId } = useOnboardingStore();

  const selectedFarm = useMemo(() => {
    if (!farms || farms.length === 0) return null;

    // Try to find the stored farm
    if (storedFarmId) {
      const found = farms.find((f) => f.id === storedFarmId);
      if (found) return found;
    }

    // Fallback to first farm
    return farms[0];
  }, [farms, storedFarmId]);

  // Automatically set the farm ID if not set
  useMemo(() => {
    if (selectedFarm && !storedFarmId) {
      setStoredFarmId(selectedFarm.id);
    }
  }, [selectedFarm, storedFarmId, setStoredFarmId]);

  return {
    selectedFarm,
    farms: farms || [],
    isLoading: farmsLoading,
    hasFarm: farms && farms.length > 0,
    farmCount: farms?.length || 0,
  };
}