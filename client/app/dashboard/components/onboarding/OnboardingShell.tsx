"use client";

import { ReactNode, FC } from "react";
import { OnboardingProgress } from "./OnboardingProgress";

interface Props {
  children: ReactNode;
  progress: { completed: number; total: number };
  currentStep: "welcome" | "farm" | "house" | "flock" | "complete";
}

export const OnboardingShell: FC<Props> = ({
  children,
  progress,
  currentStep,
}) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 p-4">
      <div className="max-w-6xl mx-auto flex flex-col-reverse lg:flex-row gap-6">
        <div className="flex-1 lg:max-w-2xl">{children}</div>

        <aside className="w-full lg:w-80">
          <OnboardingProgress
            completed={progress.completed}
            total={progress.total}
            currentStep={currentStep}
          />
        </aside>
      </div>
    </div>
  );
};
