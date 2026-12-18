// app/dashboard/components/onboarding/SetupResume.tsx
"use client";

import { useRouter } from "next/navigation";
import {
  Bird,
  ArrowRight,
  CheckCircle2,
  Building2,
  Users,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

import type { OnboardingNextStep } from "@/lib/hooks/useOnboardingState";

interface SetupResumeProps {
  farm: any;
  completedSteps: number;
  totalSteps: number;
  nextStep: OnboardingNextStep;
  user: { fullName?: string; firstName?: string } | null;
}

export function SetupResume({
  farm,
  completedSteps,
  totalSteps,
  nextStep,
  user,
}: SetupResumeProps) {
  const router = useRouter();
  const firstName =
    user?.fullName?.split(" ")[0] || user?.firstName || "Farmer";

  const steps = [
    {
      key: "farm",
      label: "Farm created",
      icon: Building2,
      completed: true,
    },
    {
      key: "house",
      label: "Add poultry house",
      icon: Users,
      completed: completedSteps >= 2,
    },
    {
      key: "flock",
      label: "Start your first flock",
      icon: Bird,
      completed: completedSteps >= 3,
    },
  ];

  const handleContinue = () => {
    if (nextStep === "house") {
      router.push(`/dashboard/onboarding?step=house&farmId=${farm.id}`);
    } else if (nextStep === "flock") {
      router.push(`/dashboard/onboarding?step=flock&farmId=${farm.id}`);
    } else if (nextStep === "dashboard") {
      router.push(`/dashboard/farms/${farm.id}`);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
      <Card className="max-w-lg w-full border-border/50 shadow-xl shadow-black/5 backdrop-blur-sm bg-card/95">
        <CardHeader className="text-center space-y-4 pb-6">
          <div className="flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 shadow-lg shadow-amber-400/25">
              <Sparkles className="h-7 w-7 text-[#070B14]" />
            </div>
          </div>
          <div>
            <CardTitle className="text-2xl font-bold text-foreground">
              Welcome back, {firstName}! 👋
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground mt-2">
              {completedSteps === totalSteps
                ? "Your farm is ready to go!"
                : `You're almost there. ${completedSteps}/${totalSteps} steps complete.`}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Progress */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Setup progress</span>
              <span className="font-medium text-foreground">
                {completedSteps}/{totalSteps}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-500"
                style={{ width: `${(completedSteps / totalSteps) * 100}%` }}
              />
            </div>
          </div>

          {/* Steps List */}
          <div className="space-y-3">
            {steps.map((step) => (
              <div key={step.key} className="flex items-center gap-3">
                <div
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                    step.completed
                      ? "bg-emerald-500/10 text-emerald-500"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {step.completed ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <step.icon className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <p
                    className={cn(
                      "text-sm font-medium",
                      step.completed
                        ? "text-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    {step.label}
                  </p>
                  {step.completed && (
                    <p className="text-xs text-emerald-500">✓ Done</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Farm Info */}
          <div className="rounded-xl bg-muted/30 p-3 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{farm.name}</span>
            {farm.location && ` · ${farm.location}`}
          </div>

          <Button
            onClick={handleContinue}
            className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-[#070B14] font-semibold shadow-lg shadow-amber-400/20 hover:shadow-amber-400/30 transition-all duration-300 hover:scale-[1.02] gap-2 group"
          >
            {completedSteps === totalSteps ? (
              <>
                Go to Dashboard
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </>
            ) : (
              <>
                Continue Setup
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
