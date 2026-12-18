"use client";

import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw, HeartPulse } from "lucide-react";

import { useScope } from "@/lib/hooks/useScope";
import { useHealthOverview } from "@/lib/hooks/health/use-health-overview";
import { healthKeys } from "@/lib/query-keys";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { SummaryCards } from "./components/summary-cards";
import { ShadowBanner } from "./components/shadow-banner";
import { TopAlertsCard } from "./components/top-alerts-card";
import { OpenIncidentsCard } from "./components/open-incidents-card";
import { WithdrawalsCard } from "./components/withdrawals-card";
import { MissingRecordsCard } from "./components/missing-records-card";
import { todayLocalIso } from "@/utils/date";

export default function HealthDashboardPage() {
  const { farmId } = useScope();
  const queryClient = useQueryClient();
  const today = todayLocalIso();

  const { data, isLoading, isFetching, refetch } = useHealthOverview(today);
  console.log("HealthDashboardPage data:", data);

  const handleRefresh = () => {
    queryClient.invalidateQueries({
      queryKey: healthKeys.overview(farmId ?? "", today),
    });
  };

  if (!farmId) {
    return (
      <div className="p-6">
        <p className="text-sm text-muted-foreground">
          Select a farm to view health data.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            <HeartPulse className="h-6 w-6 text-primary" />
            Health
          </h1>
          <p className="text-sm text-muted-foreground">
            Monitor flock health, incidents, and food-safety status.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isFetching}
        >
          <RefreshCw
            className={`mr-1.5 h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      </div>

      {/* Shadow banner (manager-only, server-enforced) */}
      {data?.alerts?.shadowCount && data.alerts.shadowCount.total > 0 && (
        <ShadowBanner farmId={farmId} counts={data.alerts.shadowCount} />
      )}

      {/* Summary cards */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Card key={i} className="p-5">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="mt-3 h-8 w-12" />
            </Card>
          ))}
        </div>
      ) : (
        <SummaryCards
          farmId={farmId}
          counts={data.alerts.counts}
          shadowCounts={data.alerts.shadowCount}
          withdrawalsCount={data.withdrawals?.length ?? 0}
        />
      )}

      {/* Main body */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {isLoading ? (
            <>
              <Card className="p-5">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="mt-4 h-20 w-full" />
              </Card>
              <Card className="p-5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="mt-4 h-20 w-full" />
              </Card>
            </>
          ) : (
            <>
              <TopAlertsCard
                alerts={data.alerts.top}
                total={data.alerts.counts.total}
                farmId={farmId}
              />
              <OpenIncidentsCard
                incidents={data.incidents.recent}
                totalOpen={data.incidents.counts.open}
                farmId={farmId}
              />
            </>
          )}
        </div>

        <div className="space-y-4">
          {isLoading ? (
            <>
              <Card className="p-5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="mt-4 h-24 w-full" />
              </Card>
              <Card className="p-5">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="mt-4 h-24 w-full" />
              </Card>
            </>
          ) : (
            <>
              <WithdrawalsCard withdrawals={data.withdrawals ?? []} />
              <MissingRecordsCard
                activeFlocks={data.missingRecords.activeFlocks}
                loggedCount={data.missingRecords.loggedCount}
                missing={data.missingRecords.missing}
                farmId={farmId}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
