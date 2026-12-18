// app/dashboard/components/onboarding/OnboardingWelcome.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bird,
  Sparkles,
  ArrowRight,
  Building2,
  Users,
  CheckCircle2,
  Plus,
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
import { useCreateFarm } from "@/lib/hooks/useFarms";
import type { FarmFormData } from "@/app/dashboard/farms/types";
import { FarmForm } from "@/app/dashboard/farms/components/FarmForm";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface OnboardingWelcomeProps {
  user: { fullName?: string; firstName?: string } | null;
}

export function OnboardingWelcome({ user }: OnboardingWelcomeProps) {
  const router = useRouter();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const createFarm = useCreateFarm();
  const firstName =
    user?.fullName?.split(" ")[0] || user?.firstName || "Farmer";

  const steps = [
    {
      icon: Building2,
      label: "Create your farm",
      description: "Name your farm and set its location",
    },
    {
      icon: Users,
      label: "Add poultry house",
      description: "Where your birds will live",
    },
    {
      icon: Bird,
      label: "Start your first flock",
      description: "Begin tracking your birds",
    },
  ];

  const handleCreateFarm = async (data: FarmFormData) => {
    try {
      const result = await createFarm.mutateAsync(data);
      // Farm created successfully, close dialog and navigate
      setIsDialogOpen(false);
      // The useCreateFarm hook already handles toast notifications
      // Navigate to the next step with the farm ID
      router.push(`/dashboard/onboarding?step=house&farmId=${result.id}`);
    } catch (error) {
      // Error is handled by the useCreateFarm hook
      console.error("Farm creation failed:", error);
    }
  };

  return (
    <>
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
        <Card className="max-w-2xl w-full border-border/50 shadow-xl shadow-black/5 backdrop-blur-sm bg-card/95 overflow-hidden">
          {/* Decorative top bar */}
          <div className="h-1.5 bg-gradient-to-r from-amber-400/80 via-amber-500 to-amber-400/80" />

          <CardHeader className="text-center space-y-4 pb-6 pt-8">
            <div className="flex justify-center">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-amber-400/20 blur-2xl" />
                <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 shadow-lg shadow-amber-400/25">
                  <Bird className="h-8 w-8 text-[#070B14]" />
                </div>
              </div>
            </div>
            <div>
              <CardTitle className="text-2xl font-bold text-foreground">
                Welcome to AgroSense, {firstName}! 👋
              </CardTitle>
              <CardDescription className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
                Let's get your poultry operation set up in 3 simple steps.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Steps */}
            <div className="space-y-3">
              {steps.map((step, index) => (
                <div
                  key={index}
                  className="flex items-center gap-4 p-3 rounded-xl border border-border/30 bg-background/30 hover:bg-background/50 transition-colors"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted/50 text-xs font-semibold text-muted-foreground">
                    <span>{index + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <step.icon className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium text-foreground">
                        {step.label}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {step.description}
                    </p>
                  </div>
                  <div className="text-muted-foreground/30">
                    <ArrowRight className="h-4 w-4" />
                  </div>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="pt-2">
              <Button
                onClick={() => setIsDialogOpen(true)}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-[#070B14] font-semibold shadow-lg shadow-amber-400/20 hover:shadow-amber-400/30 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] gap-2 group"
              >
                <Plus className="h-4 w-4" />
                Create Your Farm
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Button>
              <p className="text-xs text-center text-muted-foreground mt-3">
                Takes about 2 minutes. You can add more details later.
              </p>
            </div>

            {/* Trust signals */}
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2 border-t border-border/30">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                Free 14-day trial
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                No credit card required
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Bird className="h-3.5 w-3.5 text-primary" />
                Built for poultry
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Create Farm Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              Create Your Farm
            </DialogTitle>
          </DialogHeader>
          <FarmForm
            onSubmit={handleCreateFarm}
            isLoading={createFarm.isPending}
            submitLabel="Create Farm & Continue"
            onCancel={() => setIsDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
