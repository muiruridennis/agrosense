"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Bird,
  ArrowRight,
  Sparkles,
  Calendar,
  Users,
  Home,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import { useQueryClient } from "@tanstack/react-query";
import { usePoultryHouses } from "@/lib/hooks/usePoultry";
import { cn } from "@/lib/utils";
import { FlockForm } from "../../farms/[farmId]/flocks/components/FlockForm";

// ──────────────────────────────────────────────────────────────
// Schema
// ──────────────────────────────────────────────────────────────

const flockSchema = z.object({
  name: z.string().min(2, "Flock name is required"),
  type: z.string().min(1, "Bird type is required"),
  count: z.string().min(1, "Number of birds is required"),
  placementDate: z.string().min(1, "Placement date is required"),
  houseId: z.string().min(1, "Poultry house is required"),
});

type FlockFormData = z.infer<typeof flockSchema>;

// ──────────────────────────────────────────────────────────────
// Component
// ──────────────────────────────────────────────────────────────

interface OnboardingFlockProps {
  farmId: string;
  onComplete?: () => void;
}

export function OnboardingFlock({ farmId, onComplete }: OnboardingFlockProps) {
  const router = useRouter();
  const [formOpen, setFormOpen] = useState(false);
  const [selectedHouseId, setSelectedHouseId] = useState("");

  const { data: houses = [], isLoading: loadingHouses } = usePoultryHouses(
    farmId || "",
  );

  // Auto-select the first house when available
  useEffect(() => {
    if (!selectedHouseId && houses.length === 1) {
      setSelectedHouseId(houses[0].id);
    }
  }, [houses, selectedHouseId]);

  const handleComplete = () => {
    if (onComplete) {
      onComplete();
    } else {
      router.push(`/dashboard/onboarding?step=complete&farmId=${farmId}`);
    }
  };

  const selectedHouse = houses.find((h) => h.id === selectedHouseId);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
      <Card className="max-w-lg w-full border-border/50 shadow-xl shadow-black/5 backdrop-blur-sm bg-card/95">
        <CardHeader className="text-center space-y-4 pb-6">
          <div className="flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 shadow-lg shadow-amber-400/25">
              <Bird className="h-7 w-7 text-[#070B14]" />
            </div>
          </div>
          <div>
            <CardTitle className="text-2xl font-bold text-foreground">
              Start your first flock
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground mt-2">
              Add your first flock and start tracking their progress
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          {/* Select a house, then open the reusable FlockForm modal */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="houseId" className="text-sm font-medium">
                Poultry house
              </Label>
              <Select
                onValueChange={(value) => setSelectedHouseId(value)}
                disabled={loadingHouses}
              >
                <SelectTrigger className="h-11 rounded-xl border-border/60 bg-background/50 px-4 text-sm focus:border-primary/40 focus:ring-2 focus:ring-primary/10">
                  <SelectValue
                    placeholder={
                      loadingHouses
                        ? "Loading houses..."
                        : "Select poultry house"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {houses.map((house) => (
                    <SelectItem key={house.id} value={house.id}>
                      {house.name}
                    </SelectItem>
                  ))}
                  {houses.length === 0 && !loadingHouses && (
                    <SelectItem value="no-houses" disabled>
                      No houses found. Create one first.
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Button
                onClick={() => setFormOpen(true)}
                disabled={
                  loadingHouses || houses.length === 0 || !selectedHouseId
                }
                className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-[#070B14] font-semibold shadow-lg shadow-amber-400/20 hover:shadow-amber-400/30 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] gap-2"
              >
                Add flock
              </Button>
            </div>

            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              You can add more details later
            </div>
          </div>

          {/* Reusable modal form */}
          {selectedHouseId && (
            <FlockForm
              farmId={farmId}
              open={formOpen}
              onOpenChange={setFormOpen}
              houseId={selectedHouseId}
              houseName={selectedHouse?.name || ""}
              onSuccess={handleComplete}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
