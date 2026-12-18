// app/dashboard/onboarding/page.tsx
"use client";

import { useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";

import { useAuth } from "@/providers/auth-provider";
import { useFarm } from "@/lib/hooks/useFarms";
import { useOnboardingState } from "@/lib/hooks/useOnboardingState";
import { DashboardSkeleton } from "../components/ui/dashboard-skeleton";

import { OnboardingWelcome } from "../components/onboarding/OnboardingWelcome";
import { OnboardingHouse } from "../components/onboarding/OnboardingHouse";
import { OnboardingFlock } from "../components/onboarding/OnboardingFlock";
import { OnboardingComplete } from "../components/onboarding/OnboardingComplete";
import { SetupResume } from "../components/onboarding/SetupResume";

type OnboardingStep = "welcome" | "farm" | "house" | "flock" | "complete" | "resume";

export default function OnboardingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const { user, isLoading: authLoading } = useAuth();

  const {
    state,
    farm,
    role,
    isLoading: onboardingLoading,
    isReady,
    isOnboarding,
    nextStep,
    progress,
  } = useOnboardingState();
  console.log("OnboardingPage state:", { state, isReady, isOnboarding });

  const step = (searchParams.get("step") || "welcome") as OnboardingStep;
  const farmIdFromUrl = searchParams.get("farmId");

  // Load the farm from the URL when present, to validate access.
  const { data: farmData, isLoading: farmLoading } = useFarm(
    farmIdFromUrl || "",
  );

  /* ─────────────────────────────────────────────────────────────────
     All redirect logic runs in a single effect.
     Rendering only happens once we know the user should be here.
     ───────────────────────────────────────────────────────────────── */

  useEffect(() => {
    if (authLoading || onboardingLoading) return;

    // ── Guard 1: user is done with onboarding (owner complete, or
    //    worker/manager who never onboards). Send to dashboard.
    if (isReady) {
      router.replace("/dashboard");
      return;
    }

    // ── Guard 2: not onboarding and not ready — shouldn't happen, but
    //    fail safe by sending to dashboard.
    if (!isOnboarding) {
      router.replace("/dashboard");
      return;
    }

    // ── Guard 3: NOT_STARTED user must be on welcome step.
    if (state === "NOT_STARTED" && step !== "welcome") {
      router.replace("/dashboard/onboarding?step=welcome");
      return;
    }

    // ── Guard 4: user has a farm but no farmId in URL. Add it.
    if (
      (state === "FARM_CREATED" || state === "HOUSE_ADDED") &&
      !farmIdFromUrl &&
      farm?.id
    ) {
      const targetStep = state === "FARM_CREATED" ? "house" : "flock";
      router.replace(
        `/dashboard/onboarding?step=${targetStep}&farmId=${farm.id}`,
      );
      return;
    }

    // ── Guard 5: prevent skipping ahead.
    if (state === "FARM_CREATED" && step === "flock") {
      router.replace(
        `/dashboard/onboarding?step=house&farmId=${farmIdFromUrl ?? farm?.id}`,
      );
      return;
    }

    if (state === "HOUSE_ADDED" && step === "house") {
      router.replace(
        `/dashboard/onboarding?step=flock&farmId=${farmIdFromUrl ?? farm?.id}`,
      );
      return;
    }

    // ── Guard 6: steps that require a farmId must have one.
    if (
      (step === "house" || step === "flock" || step === "complete") &&
      !farmIdFromUrl &&
      !farm?.id
    ) {
      router.replace("/dashboard/onboarding?step=welcome");
      return;
    }
  }, [
    authLoading,
    onboardingLoading,
    isReady,
    isOnboarding,
    state,
    step,
    farmIdFromUrl,
    farm?.id,
    router,
  ]);

  /* ─────────────────────────────────────────────────────────────────
     Loading states.
     ───────────────────────────────────────────────────────────────── */

  if (authLoading || onboardingLoading) {
    return <DashboardSkeleton />;
  }

  // If we're about to redirect, don't render anything while the effect
  // runs. Render null so there's no flash of onboarding content.
  if (isReady || !isOnboarding) {
    return null;
  }

  /* ─────────────────────────────────────────────────────────────────
     Render the correct step.
     ───────────────────────────────────────────────────────────────── */

  const resolvedFarmId = farmIdFromUrl ?? farm?.id ?? "";

  switch (step) {
    case "welcome":
      return <OnboardingWelcome user={user} />;

    case "house":
      if (!resolvedFarmId) return null;
      return <OnboardingHouse farmId={resolvedFarmId} />;

    case "flock":
      if (!resolvedFarmId) return null;
      return <OnboardingFlock farmId={resolvedFarmId} />;

    case "complete":
      if (!resolvedFarmId) return null;
      return <OnboardingComplete farmId={resolvedFarmId} />;

    case "resume":
      if (!resolvedFarmId || !farmData) return null;
      return (
        <SetupResume
          farm={farmData}
          completedSteps={progress.completed}
          totalSteps={progress.total}
          nextStep={nextStep}
          user={user}
        />
      );

    case "farm":
    // Legacy step name — treat as "house" for backward compatibility.
    default:
      if (!resolvedFarmId) {
        return <OnboardingWelcome user={user} />;
      }
      return <OnboardingHouse farmId={resolvedFarmId} />;
  }
}