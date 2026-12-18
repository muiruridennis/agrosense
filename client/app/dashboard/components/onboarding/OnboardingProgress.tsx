"use client";

import { FC } from "react";
import { Building2, Users, Bird } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  completed: number;
  total: number;
  currentStep: "welcome" | "farm" | "house" | "flock" | "complete";
}

export const OnboardingProgress: FC<Props> = ({
  completed,
  total,
  currentStep,
}) => {
  const steps = [
    { key: "farm", label: "Farm", icon: Building2 },
    { key: "house", label: "Poultry house", icon: Users },
    { key: "flock", label: "First flock", icon: Bird },
  ];

  return (
    <div className="w-full sm:max-w-xs">
      <div className="rounded-xl bg-muted/10 p-4">
        <div className="text-sm font-semibold text-foreground mb-2">
          Set up your farm
        </div>
        <div className="text-xs text-muted-foreground mb-3">
          {completed}/{total} complete
        </div>

        <div className="space-y-3">
          {steps.map((s, idx) => {
            const done = idx + 1 <= completed;
            const active =
              (!done && currentStep === (s.key as any)) ||
              (currentStep === "welcome" && s.key === "farm");

            return (
              <div key={s.key} className="flex items-center gap-3">
                <div
                  className={cn(
                    "h-9 w-9 flex items-center justify-center rounded-full",
                    done
                      ? "bg-emerald-500/10 text-emerald-500"
                      : active
                        ? "bg-amber-500/10 text-amber-500"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  <s.icon className="h-4 w-4" />
                </div>

                <div>
                  <div
                    className={cn(
                      "text-sm font-medium",
                      done ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {s.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
