// app/dashboard/components/onboarding/OnboardingComplete.tsx
"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Bird, Sparkles, ArrowRight, TrendingUp, Egg, Syringe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface OnboardingCompleteProps {
  farmId: string;
}

export function OnboardingComplete({ farmId }: OnboardingCompleteProps) {
  const router = useRouter();

  const features = [
    {
      icon: Egg,
      title: "Track production",
      description: "Log daily egg production and monitor trends",
    },
    {
      icon: Syringe,
      title: "Monitor health",
      description: "Keep vaccination records and health alerts",
    },
    {
      icon: TrendingUp,
      title: "Market insights",
      description: "Stay informed with live poultry prices",
    },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
      <Card className="max-w-lg w-full border-border/50 shadow-xl shadow-black/5 backdrop-blur-sm bg-card/95">
        <CardHeader className="text-center space-y-4 pb-6">
          <div className="flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-500 shadow-lg shadow-emerald-400/25">
              <CheckCircle2 className="h-8 w-8 text-white" />
            </div>
          </div>
          <div>
            <CardTitle className="text-2xl font-bold text-foreground">
              🎉 You're all set!
            </CardTitle>
            <CardDescription className="text-sm text-muted-foreground mt-2">
              Your farm is ready to start tracking poultry data.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* What you can do now */}
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground text-center">
              Here's what you can do next:
            </p>
            <div className="grid gap-3">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="flex items-center gap-4 p-3 rounded-xl border border-border/50 bg-background/50"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/5 text-primary">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {feature.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Button
              onClick={() => router.push(`/dashboard/farms/${farmId}`)}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-[#070B14] font-semibold shadow-lg shadow-amber-400/20 hover:shadow-amber-400/30 transition-all duration-300 hover:scale-[1.02] gap-2 group"
            >
              Go to my dashboard
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Button>

            <Button
              asChild
              variant="outline"
              className="w-full h-11 rounded-xl border-border/60 bg-background/50 hover:bg-muted/50"
            >
              <Link href="/market">
                Explore market prices
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}