import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Scope =
  | { type: "all" }
  | { type: "farm"; farmId: string };

interface ScopeState {
  scope: Scope;
  setAllFarmsScope: () => void;
  setFarmScope: (farmId: string) => void;
  reset: () => void;
}

export const useScopeStore = create<ScopeState>()(
  persist(
    (set) => ({
      scope: { type: "all" },

      setAllFarmsScope: () =>
        set((state) => {
          // Already viewing all farms — don't update state.
          if (state.scope.type === "all") {
            return state;
          }

          return {
            scope: { type: "all" },
          };
        }),

      setFarmScope: (farmId) =>
        set((state) => {
          // Already viewing this exact farm — don't update state.
          if (
            state.scope.type === "farm" &&
            state.scope.farmId === farmId
          ) {
            return state;
          }

          return {
            scope: {
              type: "farm",
              farmId,
            },
          };
        }),

      reset: () =>
        set((state) => {
          // Already reset to All Farms.
          if (state.scope.type === "all") {
            return state;
          }

          return {
            scope: { type: "all" },
          };
        }),
    }),
    {
      name: "agrosense-scope",
    },
  ),
);