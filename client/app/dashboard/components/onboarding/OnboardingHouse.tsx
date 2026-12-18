// app/dashboard/components/onboarding/OnboardingHouse.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Sparkles } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { HouseForm } from "../../farms/[farmId]/houses/components/HouseForm";

interface OnboardingHouseProps {
  farmId: string;
}

export function OnboardingHouse({ farmId }: OnboardingHouseProps) {
  const router = useRouter();
  const [formOpen, setFormOpen] = useState(true);

  const handleHouseCreated = () => {
    // After successful creation, navigate to the next step
    router.push(`/dashboard/onboarding?step=flock&farmId=${farmId}`);
  };

  return (
    <Card className="max-w-lg w-full border-border/50 shadow-xl shadow-black/5 backdrop-blur-sm bg-card/95">
      <CardHeader className="text-center space-y-4 pb-6">
        <div className="flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 shadow-lg shadow-amber-400/25">
            <Building2 className="h-7 w-7 text-[#070B14]" />
          </div>
        </div>
        <div>
          <CardTitle className="text-2xl font-bold text-foreground">
            Add a poultry house
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground mt-2">
            Where do your birds live? Add your first poultry house.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="pb-6">
        {/* Reuse the existing HouseForm component */}
        <HouseForm
          open={formOpen}
          onOpenChange={setFormOpen}
          farmId={farmId}
          onSuccess={handleHouseCreated}
        />

        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground mt-4">
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          You can always add more houses later
        </div>
      </CardContent>
    </Card>
  );
}
