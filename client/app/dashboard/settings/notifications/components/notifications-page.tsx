"use client";

import { Bell } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useNotificationPreferences } from "@/lib/hooks/settings/use-notification-preferences";
import { ChannelsForm } from "./channels-form";
import { QuietHoursForm } from "./quiet-hours-form";
import { CategoriesSection } from "./categories-section";
import { ResetForm } from "./reset-form";

export function NotificationsPage() {
  const { data: prefs, isLoading, isError } = useNotificationPreferences();

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          <Bell className="h-6 w-6 text-primary" />
          Notifications
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Control how AgroSense contacts you. Changes save immediately.
        </p>
      </div>

      {isLoading ? (
        <>
          <Card className="p-6">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="mt-4 h-10 w-full" />
            <Skeleton className="mt-2 h-10 w-full" />
          </Card>
          <Card className="p-6">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="mt-4 h-10 w-full" />
          </Card>
          <Card className="p-6">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="mt-4 h-16 w-full" />
            <Skeleton className="mt-2 h-16 w-full" />
          </Card>
        </>
      ) : isError || !prefs ? (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          Could not load notification preferences. Try refreshing.
        </Card>
      ) : (
        <>
          <ChannelsForm initialChannels={prefs.channels} />
          <QuietHoursForm
            initialQuietHours={
              prefs.quietHours ?? {
                enabled: false,
                start: "22:00",
                end: "08:00",
                days: ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"],
                overrideForCritical: true,
              }
            }
          />
          <CategoriesSection
            categories={
              (prefs.categories ?? {}) as Record<
                string,
                {
                  enabled: boolean;
                  priority: "low" | "medium" | "high" | "critical";
                  frequency: "instant" | "daily" | "weekly";
                }
              >
            }
          />
          <ResetForm />
        </>
      )}
    </div>
  );
}