// app/dashboard/farms/[farmId]/flocks/components/FlockDetailPage.tsx
"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { useFlock } from "@/lib/hooks/usePoultry";
import {
  useFlockSummary,
  useFlockFeedEfficiency,
  useEggProductionTrend,
  useGrowthTrend,
} from "@/lib/hooks/useFlockAnalytics";
import { useFlockTodayStatuses } from "@/lib/hooks/scoped/useFlockTodayStatuses";

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

import { FlockKpiRow } from "./FlockKpiRow";
import { FlockOverviewTab } from "./FlockOverviewTab";
import { FlockAnalyticsTab } from "./FlockAnalyticsTab";
import { FlockDetailSkeleton } from "./FlockDetailSkeleton";

import { hasCapability } from "../../capabilities";
import { FlockRecordsTab } from "../../components/FlockRecordsTab";
import { FlockVaccinationsTab } from "./vaccinations/FlockVaccinationsTab";

interface Props {
  farmId: string;
  flockId: string;
}

export function FlockDetailPage({ farmId, flockId }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { data: flock, isLoading: flockLoading } = useFlock(farmId, flockId);
  const { data: summary, isLoading: summaryLoading } = useFlockSummary(
    farmId,
    flockId,
  );

  const { byFlockId: todayStatuses } = useFlockTodayStatuses(farmId, [flockId]);
  const todayStatus = todayStatuses[flockId];

  const flockType = flock?.type as string | undefined;

  /* ── Capability-driven data ─────────────────────────────── */
  const hasEggs = hasCapability(flockType, "egg_production");
  const hasGrowth = hasCapability(flockType, "growth_tracking");

  const { data: feedEfficiency } = useFlockFeedEfficiency(farmId, flockId);
  const { data: eggTrend } = useEggProductionTrend(
    farmId,
    flockId,
    hasEggs ? 30 : undefined,
  );
  const { data: growthTrend } = useGrowthTrend(
    farmId,
    flockId,
    hasGrowth ? 30 : undefined,
  );

  const isLoading = flockLoading || summaryLoading;

  /* ── Active tab lives in the URL (?tab=records) so a refresh, a shared
        link and the form's "back to records" all land in the right place. */
  const showAnalytics = hasEggs || hasGrowth;
  const requestedTab = searchParams.get("tab");
  const tab =
    requestedTab === "overview" ||
    requestedTab === "records" ||
    requestedTab === "vaccinations" ||
    (requestedTab === "analytics" && showAnalytics)
      ? requestedTab
      : "records";

  const handleTabChange = (next: string) => {
    const isDefault = next === "records";
    router.replace(isDefault ? pathname : `${pathname}?tab=${next}`, {
      scroll: false,
    });
  };

  /* ── Action handlers ────────────────────────────────────── */
  const handleAddRecord = () => {
    router.push(`/dashboard/farms/${farmId}/flocks/${flockId}/records/new`);
  };

  if (isLoading) {
    return <FlockDetailSkeleton />;
  }

  if (!flock) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="rounded-2xl border border-dashed border-border bg-card/50 py-16 text-center">
          <p className="text-[13px] font-medium text-foreground">
            Flock not found
          </p>
          <p className="mt-1 text-[11.5px] text-foreground-subtle">
            It may have been deleted or you don't have access.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-6">
      <div className="mt-6">
        <FlockKpiRow flock={flock} summary={summary} />
      </div>

      <div className="mt-6">
        <Tabs value={tab} onValueChange={handleTabChange}>
          <TabsList variant="line" className="segmented">
            <TabsTrigger value="records">Records</TabsTrigger>
            <TabsTrigger value="vaccinations">Vaccinations</TabsTrigger>
            {showAnalytics && (
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
            )}
            <TabsTrigger value="overview">More</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-5">
            <FlockOverviewTab
              farmId={farmId}
              flock={flock}
              summary={summary}
              feedEfficiency={feedEfficiency}
            />
          </TabsContent>

          <TabsContent value="records" className="mt-5">
            <FlockRecordsTab flock={flock} farmId={farmId} />
          </TabsContent>
          <TabsContent value="vaccinations" className="mt-5">
            <FlockVaccinationsTab
              farmId={farmId}
              flockId={flockId}
              flock={flock}
            />
          </TabsContent>

          {showAnalytics && (
            <TabsContent value="analytics" className="mt-5">
              <FlockAnalyticsTab
                flock={flock}
                summary={summary}
                eggTrend={eggTrend}
                growthTrend={growthTrend}
                feedEfficiency={feedEfficiency}
                hasEggs={hasEggs}
                hasGrowth={hasGrowth}
              />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}
