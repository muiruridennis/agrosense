// lib/hooks/useOnboardingState.ts
"use client";

import { useMemo } from "react";
import { useSelectedFarm } from "./useSelectedFarm";
import { usePoultryHouses, useFarmFlocks } from "./usePoultry";
import { useMyFarmRole } from "./useMyFarmRole";

export type OnboardingState =
  | "NOT_STARTED"     // No farm exists — first-time owner
  | "FARM_CREATED"    // Farm exists, no houses
  | "HOUSE_ADDED"     // Farm + houses exist, no flocks
  | "COMPLETED"       // Farm fully set up
  | "NOT_APPLICABLE"; // Worker or manager — onboarding isn't their job

export type OnboardingNextStep =
  | "welcome"
  | "house"
  | "flock"
  | "dashboard";

export function useOnboardingState() {
  const { selectedFarm: farm, isLoading: selectedFarmLoading } =
    useSelectedFarm();
  const farmId = farm?.id;

  const { data: role, isLoading: roleLoading } = useMyFarmRole(
    farmId ?? "",
  );

  const { data: houses, isLoading: housesLoading } = usePoultryHouses(
    farmId || "",
  );

  const { data: flocks, isLoading: flocksLoading } = useFarmFlocks(
    farmId || "",
  );

  const isLoading =
    selectedFarmLoading ||
    roleLoading ||
    housesLoading ||
    flocksLoading;

  const hasFarm = Boolean(farm);
  const hasHouses = Boolean(houses && houses.length > 0);
  const hasFlocks = Boolean(flocks && flocks.length > 0);

  const isOwner = role === "owner";
  const isManager = role === "manager";
  const isWorker = role === "worker";

  /**
   * State machine.
   *
   * Owners traverse the setup pipeline based on farm completeness.
   * Managers and workers never onboard — they're added to a farm that
   * already exists, so their onboarding is always "not applicable."
   *
   * A user with no farm at all is only NOT_STARTED if they're about to
   * become an owner (no role yet, or role is null). A worker who lost
   * their farm membership falls through to NOT_APPLICABLE.
   */
  const state = useMemo<OnboardingState>(() => {
    // No farm at all → an owner-to-be starting fresh.
    if (!hasFarm || !farm) {
      // If we know the user is a worker/manager, they shouldn't be here
      // trying to create a farm.
      if (isWorker || isManager) return "NOT_APPLICABLE";
      return "NOT_STARTED";
    }

    // Owners go through the pipeline.
    if (isOwner) {
      if (!hasHouses) return "FARM_CREATED";
      if (!hasFlocks) return "HOUSE_ADDED";
      return "COMPLETED";
    }

    // Managers and workers are past onboarding the moment they're added.
    if (isManager || isWorker) return "NOT_APPLICABLE";

    // No role yet (still loading, or membership missing) — treat as
    // NOT_STARTED so the caller can render a loading state.
    return "NOT_STARTED";
  }, [hasFarm, farm, hasHouses, hasFlocks, isOwner, isManager, isWorker]);

  const nextStep = useMemo<OnboardingNextStep>(() => {
    switch (state) {
      case "NOT_STARTED":
        return "welcome";
      case "FARM_CREATED":
        return "house";
      case "HOUSE_ADDED":
        return "flock";
      case "COMPLETED":
      case "NOT_APPLICABLE":
        return "dashboard";
    }
  }, [state]);

  const progress = useMemo(() => {
    if (state === "COMPLETED" || state === "NOT_APPLICABLE") {
      return { completed: 3, total: 3 };
    }
    if (state === "NOT_STARTED") {
      return { completed: 0, total: 3 };
    }
    if (state === "FARM_CREATED") {
      return { completed: 1, total: 3 };
    }
    return { completed: 2, total: 3 };
  }, [state]);

  const isOnboarding =
    state === "NOT_STARTED" ||
    state === "FARM_CREATED" ||
    state === "HOUSE_ADDED";

  const isReady =
    state === "COMPLETED" || state === "NOT_APPLICABLE";

  return {
    state,
    isLoading,
    farm,
    role,
    houses: houses || [],
    flocks: flocks || [],
    progress,
    nextStep,
    hasFarm,
    hasHouses,
    hasFlocks,
    isOwner,
    isManager,
    isWorker,
    isOnboarding,
    isReady,
  };
}