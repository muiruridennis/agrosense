import { create } from "zustand";
import { persist } from "zustand/middleware";

interface OnboardingState {
  // Stored farm ID (persisted)
  storedFarmId: string | null;

  // UI state (not persisted)
  isOnboarding: boolean;
  currentStep: "welcome" | "farm" | "house" | "flock" | "complete";
  onboardingComplete: boolean;

  // Actions
  setStoredFarmId: (id: string) => void;
  setCurrentStep: (step: OnboardingState["currentStep"]) => void;
  markComplete: () => void;
  reset: () => void;
  startOnboarding: () => void;
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      // Initial state
      storedFarmId: null,
      isOnboarding: false,
      currentStep: "welcome",
      onboardingComplete: false,

      // Actions
      setStoredFarmId: (id) => set({ storedFarmId: id }),

      setCurrentStep: (step) => set({ currentStep: step, isOnboarding: true }),

      markComplete: () =>
        set({
          onboardingComplete: true,
          isOnboarding: false,
          currentStep: "complete",
        }),

      reset: () =>
        set({
          storedFarmId: null,
          isOnboarding: false,
          currentStep: "welcome",
          onboardingComplete: false,
        }),

      startOnboarding: () =>
        set({
          isOnboarding: true,
          currentStep: "welcome",
        }),
    }),
    {
      name: "agrosense-onboarding-storage",
      // Persist only the convenience storedFarmId. Do NOT persist onboardingComplete
      partialize: (state) => ({ storedFarmId: state.storedFarmId }),
    },
  ),
);
