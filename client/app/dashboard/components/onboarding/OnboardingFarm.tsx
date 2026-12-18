// app/dashboard/components/onboarding/OnboardingFarm.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Bird, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/api/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const farmSchema = z.object({
  name: z.string().min(2, "Farm name is required"),
  location: z.string().min(2, "Location is required"),
});

type FarmFormData = z.infer<typeof farmSchema>;

export function OnboardingFarm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [farmType, setFarmType] = useState<"broilers" | "layers" | "both">(
    "both",
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FarmFormData>({
    resolver: zodResolver(farmSchema),
    defaultValues: {
      name: "",
      location: "",
    },
  });

  const onSubmit = async (data: FarmFormData) => {
    setIsLoading(true);
    try {
      const resp = await apiClient.post("/farms", {
        name: data.name,
        location: data.location,
        type: "poultry",
        farmType: farmType,
      });

      toast.success("Farm created successfully!");
      const id = resp?.data?.id;
      if (id) {
        router.push(`/dashboard/onboarding?step=house&farmId=${id}`);
      } else {
        router.push(`/dashboard/onboarding?step=house`);
      }
    } catch (error) {
      toast.error("Failed to create farm. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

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
              Create your farm
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-2">
              Tell us about your poultry operation
            </p>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Farm Name */}
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-sm font-medium">
                Farm name
              </Label>
              <Input
                id="name"
                placeholder="John's Poultry Farm"
                className="h-11 rounded-xl border-border/60 bg-background/50 px-4 text-sm focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
                {...register("name")}
                disabled={isLoading}
              />
              {errors.name && (
                <p className="text-sm text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Location */}
            <div className="space-y-1.5">
              <Label htmlFor="location" className="text-sm font-medium">
                Location
              </Label>
              <Input
                id="location"
                placeholder="Ruiru, Kiambu"
                className="h-11 rounded-xl border-border/60 bg-background/50 px-4 text-sm focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
                {...register("location")}
                disabled={isLoading}
              />
              {errors.location && (
                <p className="text-sm text-destructive">
                  {errors.location.message}
                </p>
              )}
            </div>

            {/* Farm Type */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Farm type</Label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: "broilers", label: "Broilers", icon: "🍗" },
                  { value: "layers", label: "Layers", icon: "🥚" },
                  { value: "both", label: "Both", icon: "🐔" },
                ].map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setFarmType(type.value as any)}
                    className={cn(
                      "py-2.5 rounded-xl border text-sm font-medium transition-all",
                      "flex items-center justify-center gap-1.5",
                      farmType === type.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border/60 bg-background/50 text-muted-foreground hover:border-primary/30 hover:bg-primary/5",
                    )}
                  >
                    <span>{type.icon}</span>
                    {type.label}
                  </button>
                ))}
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-[#070B14] font-semibold shadow-lg shadow-amber-400/20 hover:shadow-amber-400/30 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] gap-2 group"
            >
              {isLoading ? (
                <>
                  <div className="h-4 w-4 border-2 border-[#070B14] border-t-transparent rounded-full animate-spin" />
                  Creating farm...
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
