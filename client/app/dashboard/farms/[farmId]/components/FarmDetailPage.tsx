// app/dashboard/farms/[farmId]/components/FarmDetailPage.tsx
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { useFarm } from "@/lib/hooks/useFarms";
import { usePoultryHouses, useFarmFlocks } from "@/lib/hooks/usePoultry";
import { usePortfolioFarm } from "@/lib/hooks/scoped/usePortfolioFarm";
import { useFlockTodayStatuses } from "@/lib/hooks/scoped/useFlockTodayStatuses";
import { useFlockUpcomingEvents } from "@/lib/hooks/scoped/useFlockUpcomingEvents";
import { useRecentActivity } from "@/lib/hooks/scoped/useRecentActivity";
import { useAlerts } from "@/lib/hooks/useAlerts";

import { FarmPageHeader } from "./FarmPageHeader";
import { FarmStatusHero } from "./FarmStatusHero";
import { QuickActionsPanel } from "./QuickActionsPanel";
import { HousesSection } from "./HousesSection";
import { KpiRow } from "./KpiRow";
import { PerformanceTrendChart } from "./PerformanceTrendChart";
import { FinancialOverviewCard } from "./FinancialOverviewCard";
import { TopAlertsCard } from "./TopAlertsCard";
import { RecentActivityCard } from "./RecentActivityCard";
import { InsightsStrip } from "./InsightsStrip";
import { FarmPageSkeleton } from "./FarmPageSkeleton";
import { RecordChooserDialog } from "./RecordChooserDialog";

import { FlockForm } from "../flocks/components/FlockForm";

import {
  computeHeroContent,
  type Lifecycle,
  type OperationalStatus,
  type DataMaturity,
  type HeroCta,
} from "./computeHeroContent";
import { DeleteHouseDialog } from "../houses/components/DeleteHouseDialog";
import { HouseForm } from "../houses/components/HouseForm";

/* ═══════════════════════════════════════════════════════════════
   HARDCODED — replace each item when the endpoint exists.
   ═══════════════════════════════════════════════════════════════ */

const HARDCODED = {
  productionRate: 98.4,
  mortalityRate: 2.1,
  eggsTotal: 11230,
  eggsDelta: 4.8,
  birdsDelta: 2.4,
  mortalityDelta: -0.7,
  feedKg: 1250,
  feedDelta: -3.2,
  fcrRatio: 2.15,
  fcrDelta: -5.3,
  trendDays: 30,
  houseMortalityOverride: 2.1,
  financeDeltas: {
    revenue: 12,
    feedCost: -6,
    operatingCost: -4,
    netProfit: 18,
  },
  priorMarginPct: 26.8,
  recordDays: 12,
} as const;

interface Props {
  farmId: string;
}

export function FarmDetailPage({ farmId }: Props) {
  const router = useRouter();

  /* ── Core data ──────────────────────────────────────────── */
  const { data: farm, isLoading: farmLoading } = useFarm(farmId);
  const { data: houses, isLoading: housesLoading } = usePoultryHouses(farmId);
  const { data: flocks, isLoading: flocksLoading } = useFarmFlocks(
    farmId,
    "active",
  );
  const { data: portfolioFarm, isLoading: insightsLoading } =
    usePortfolioFarm(farmId);
  const { data: alerts, isLoading: alertsLoading } = useAlerts();

  const isLoading =
    farmLoading ||
    housesLoading ||
    flocksLoading ||
    insightsLoading ||
    alertsLoading;

  const houseList = (houses ?? []) as any[];
  const flockList = (flocks ?? []) as any[];

  /* ── Modal state ────────────────────────────────────────── */
  const [houseFormOpen, setHouseFormOpen] = useState(false);
  const [flockFormHouse, setFlockFormHouse] = useState<any | null>(null);
  const [recordChooserOpen, setRecordChooserOpen] = useState(false);
  // ── New imports ──────────────────────────────────────────────

  // ── New state inside the component ──────────────────────────
  const [editingHouse, setEditingHouse] = useState<any | null>(null);
  const [deletingHouse, setDeletingHouse] = useState<any | null>(null);

  /* ── Lifecycle ──────────────────────────────────────────── */
  const lifecycle: Lifecycle = useMemo(() => {
    if (houseList.length === 0) return "SETUP_NO_HOUSES";
    if (flockList.length === 0) return "SETUP_NO_FLOCKS";
    if (HARDCODED.recordDays < 7) return "STARTING_UP";
    return "RUNNING";
  }, [houseList.length, flockList.length]);

  /* ── Flock-scoped secondary data ────────────────────────── */
  const flockIds = useMemo(() => flockList.map((f) => f.id), [flockList]);
  const { byFlockId: todayStatuses } = useFlockTodayStatuses(farmId, flockIds);
  const { events: upcomingEvents } = useFlockUpcomingEvents(farmId, flockIds);
  const { entries: activityEntries } = useRecentActivity(
    farmId,
    flockList.map((f) => ({ id: f.id, name: f.name })),
  );

  /* ── flocksByHouse ───────────────────────────────────────
     A house can have multiple flocks. The backend's Flock DTO
     may expose the house reference under different field names
     (houseId, poultryHouseId, house.id, etc.). This resolver
     handles the common cases so we don't break when the backend
     changes shape. */
  const resolveHouseId = (flock: any): string | null => {
    if (!flock) return null;
    return (
      flock.houseId ??
      flock.poultryHouseId ??
      flock.poultry_house_id ??
      flock.house?.id ??
      flock.poultryHouse?.id ??
      null
    );
  };

  const flocksByHouse = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const f of flockList) {
      const hid = resolveHouseId(f);
      if (!hid) continue;
      const arr = map.get(hid) ?? [];
      arr.push(f);
      map.set(hid, arr);
    }
    return map;
  }, [flockList]);

  /* ── Operational status ─────────────────────────────────── */
  const operational: OperationalStatus = useMemo(() => {
    const missingFlocks = flockList.filter((f) => !todayStatuses[f.id]?.exists);
    const missing = missingFlocks.length;

    const insights = portfolioFarm?.insights ?? [];
    const critical = insights.filter(
      (i: any) => i.severity === "critical" || i.severity === "high",
    ).length;
    const actionable = insights.filter((i: any) => i.isActionable).length;

    const soleMissingFlock =
      missing === 1 && missingFlocks[0]
        ? { id: missingFlocks[0].id, name: missingFlocks[0].name ?? "Flock" }
        : null;

    return {
      todayIncomplete: missing > 0 && flockList.length > 0,
      hasCritical: critical > 0,
      hasAttention: actionable > 0 && critical === 0,
      actionableCount: actionable,
      criticalCount: critical,
      missingRecordCount: missing,
      soleMissingFlock,
    };
  }, [flockList, todayStatuses, portfolioFarm]);

  /* ── Data maturity ──────────────────────────────────────── */
  const maturity: DataMaturity = useMemo(
    () => ({
      recordDays: HARDCODED.recordDays,
      sufficient: HARDCODED.recordDays >= 7,
    }),
    [],
  );

  /* ── Performance map ────────────────────────────────────── */
  const flockPerformanceMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const fp of portfolioFarm?.flockPerformance ?? []) {
      map.set(fp.flockId, fp);
    }
    return map;
  }, [portfolioFarm]);

  /* ── Hero inputs ────────────────────────────────────────── */
  const firstEmptyHouse = useMemo(() => {
    const empty = houseList.find(
      (h) => (flocksByHouse.get(h.id)?.length ?? 0) === 0,
    );
    return empty ? { id: empty.id, name: empty.name } : null;
  }, [houseList, flocksByHouse]);

  const emptyHouseCount = useMemo(
    () =>
      houseList.filter((h) => (flocksByHouse.get(h.id)?.length ?? 0) === 0)
        .length,
    [houseList, flocksByHouse],
  );

  const topInsight = useMemo(() => {
    const insights = portfolioFarm?.insights ?? [];
    if (insights.length === 0) return null;
    const rank: Record<string, number> = {
      critical: 4,
      high: 3,
      medium: 2,
      low: 1,
    };
    const sorted = [...insights].sort(
      (a: any, b: any) => (rank[b.severity] ?? 0) - (rank[a.severity] ?? 0),
    );
    const top = sorted[0];
    return { title: top.title, flockName: top.flockName ?? null };
  }, [portfolioFarm]);

  const informationalInsightCount = useMemo(() => {
    const insights = portfolioFarm?.insights ?? [];
    return insights.filter((i: any) => !i.isActionable).length;
  }, [portfolioFarm]);

  const heroContent = useMemo(
    () =>
      computeHeroContent({
        lifecycle,
        operational,
        maturity,
        firstEmptyHouse,
        emptyHouseCount,
        topInsight,
        informationalInsightCount,
      }),
    [
      lifecycle,
      operational,
      maturity,
      firstEmptyHouse,
      emptyHouseCount,
      topInsight,
      informationalInsightCount,
    ],
  );

  /* ── Hero action handler ────────────────────────────────── */
  const handleHeroAction = (cta: HeroCta) => {
    const { action } = cta;
    switch (action.kind) {
      case "openCreateHouse":
        setHouseFormOpen(true);
        break;
      case "openCreateFlock": {
        const house = houseList.find((h) => h.id === action.houseId);
        if (house) setFlockFormHouse(house);
        break;
      }
      case "openRecordChooser":
        setRecordChooserOpen(true);
        break;
      case "navigate":
        router.push(`/dashboard/farms/${farmId}${action.href}`);
        break;
    }
  };

  /* ── KPI data (HARDCODED) ───────────────────────────────── */
  const totalBirds = portfolioFarm?.birds?.active ?? 0;

  const kpiData = useMemo(
    () => ({
      birds: {
        total: totalBirds,
        delta: HARDCODED.birdsDelta,
        spark: sampleSpark(28, totalBirds || 1000, 0.02, true),
      },
      eggs: {
        total: HARDCODED.eggsTotal,
        delta: HARDCODED.eggsDelta,
        spark: sampleSpark(28, HARDCODED.eggsTotal, 0.03, true),
      },
      mortality: {
        rate: HARDCODED.mortalityRate,
        delta: HARDCODED.mortalityDelta,
        spark: sampleSpark(28, HARDCODED.mortalityRate, 0.08),
      },
      feed: {
        totalKg: HARDCODED.feedKg,
        delta: HARDCODED.feedDelta,
        spark: sampleSpark(28, HARDCODED.feedKg, 0.04),
      },
      fcr: {
        ratio: HARDCODED.fcrRatio,
        delta: HARDCODED.fcrDelta,
        spark: sampleSpark(28, HARDCODED.fcrRatio, 0.02),
      },
    }),
    [totalBirds],
  );

  const trend = useMemo(() => sampleTrend(HARDCODED.trendDays), []);

  /* ── Alerts ─────────────────────────────────────────────── */
  const topAlerts = useMemo(() => {
    const rank: Record<string, number> = {
      critical: 4,
      high: 3,
      medium: 2,
      low: 1,
    };
    return (alerts ?? [])
      .filter((a) => !a.resolved)
      .slice()
      .sort((a, b) => (rank[b.severity] ?? 0) - (rank[a.severity] ?? 0))
      .slice(0, 4)
      .map((a) => ({
        id: a.id,
        kind: mapAlertKind(a.type),
        title: a.title,
        description: a.message,
        createdAt: a.createdAt,
        tone:
          a.severity === "critical" || a.severity === "high"
            ? ("danger" as const)
            : a.severity === "medium"
              ? ("warning" as const)
              : ("info" as const),
        href: `/dashboard/farms/${farmId}/insights`,
      }));
  }, [alerts, farmId]);

  /* ── Activity feed ──────────────────────────────────────── */
  const activityFeed = useMemo(() => {
    return (activityEntries ?? []).slice(0, 5).map((e: any) => ({
      id: e.id,
      kind: mapActivityKind(e.recordType),
      title: e.title,
      description: e.description,
      createdAt: e.createdAt,
      href: `/dashboard/farms/${farmId}/poultry/flocks/${e.flockId}`,
    }));
  }, [activityEntries, farmId]);

  /* ── Insights strip ─────────────────────────────────────── */
  const insightsStrip = useMemo(() => {
    const list = portfolioFarm?.insights ?? [];
    return list.slice(0, 3).map((i: any, idx: number) => ({
      id: `strip-${idx}`,
      tone:
        i.severity === "critical" || i.severity === "high"
          ? ("danger" as const)
          : i.severity === "medium"
            ? ("warning" as const)
            : ("success" as const),
      title: i.title,
      description: i.description ?? "",
      ctaLabel:
        i.category === "feed"
          ? "Go to Feed Inventory"
          : i.category === "production"
            ? "View Production Report"
            : "View House Details",
      ctaHref: `/dashboard/farms/${farmId}/insights`,
    }));
  }, [portfolioFarm, farmId]);

  /* ── Financial (HARDCODED) ──────────────────────────────── */
  const financial = useMemo(
    () => ({
      revenue: 2340,
      feedCost: 980,
      operatingCost: 620,
      netProfit: 740,
      marginPct: 31.6,
      priorMarginPct: HARDCODED.priorMarginPct,
      deltas: HARDCODED.financeDeltas,
    }),
    [],
  );

  /* ── Section visibility ─────────────────────────────────── */
  const showKpiRow =
    lifecycle !== "SETUP_NO_HOUSES" && lifecycle !== "SETUP_NO_FLOCKS";
  const showHouses = houseList.length > 0;
  const showChart = maturity.recordDays >= 3 && flockList.length > 0;
  const showAlerts = (alerts ?? []).some((a) => !a.resolved);
  const showFinancial = false;
  const showActivity = (activityEntries ?? []).length > 0;
  const showInsights = (portfolioFarm?.insights ?? []).length > 0;

  /* ── Loading + not-found ────────────────────────────────── */
  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1440px] px-6 py-6">
        <FarmPageSkeleton />
      </div>
    );
  }

  if (!farm) {
    return (
      <div className="mx-auto max-w-[1440px] px-6 py-6">
        <div className="rounded-2xl border border-dashed border-border bg-card/50 py-16 text-center">
          <p className="text-sm font-medium text-foreground">Farm not found</p>
          <p className="mt-1 text-xs text-foreground-subtle">
            This farm may have been deleted or you don't have access.
          </p>
        </div>
      </div>
    );
  }

  /* ── Render ─────────────────────────────────────────────── */
  const today = new Date();
  const rangeStart = new Date(today);
  rangeStart.setDate(today.getDate() - 6);

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 px-6 py-6">
      <FarmPageHeader
        farm={farm}
        houseCount={houseList.length}
        birdCount={totalBirds}
        rangeStart={rangeStart}
        rangeEnd={today}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <FarmStatusHero
          content={heroContent}
          kpis={{
            birds: totalBirds,
            houses: houseList.length,
            productionRate: HARDCODED.productionRate,
            mortalityRate: HARDCODED.mortalityRate,
          }}
          imageUrl={farm.imageUrl ?? farm.image ?? null}
          hrefBase={`/dashboard/farms/${farmId}`}
          onAction={handleHeroAction}
        />
        <QuickActionsPanel farmId={farmId} />
      </div>
      {showKpiRow && (
        <KpiRow
          birds={kpiData.birds}
          eggs={kpiData.eggs}
          mortality={kpiData.mortality}
          feed={kpiData.feed}
          fcr={kpiData.fcr}
        />
      )}
      {showHouses && (
        <HousesSection
          farmId={farmId}
          houses={houseList}
          flocksByHouse={flocksByHouse}
          flockPerformanceMap={flockPerformanceMap}
          onAddFlock={(house) => setFlockFormHouse(house)}
          onAddHouse={() => setHouseFormOpen(true)}
          onEditHouse={(house) => setEditingHouse(house)}
          onDeleteHouse={(house) => setDeletingHouse(house)}
        />
      )}
      {showChart && (
        <PerformanceTrendChart
          production={trend.production}
          mortality={trend.mortality}
          dates={trend.dates}
        />
      )}
      {(showFinancial || showAlerts || showActivity) && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {showFinancial && (
            <FinancialOverviewCard
              revenue={financial.revenue}
              feedCost={financial.feedCost}
              operatingCost={financial.operatingCost}
              netProfit={financial.netProfit}
              marginPct={financial.marginPct}
              priorMarginPct={financial.priorMarginPct}
              deltas={financial.deltas}
            />
          )}
          {showAlerts && <TopAlertsCard farmId={farmId} alerts={topAlerts} />}
          {showActivity && (
            <RecentActivityCard farmId={farmId} entries={activityFeed} />
          )}
        </div>
      )}
      {showInsights && (
        <InsightsStrip farmId={farmId} insights={insightsStrip} />
      )}
      {/* ── Modals ────────────────────────────────────────── */}

      <HouseForm
        open={houseFormOpen}
        onOpenChange={setHouseFormOpen}
        farmId={farmId}
      />
      {editingHouse && (
        <HouseForm
          open={!!editingHouse}
          onOpenChange={(open) => {
            if (!open) setEditingHouse(null);
          }}
          farmId={farmId}
          editingHouse={editingHouse}
        />
      )}
      {deletingHouse && (
        <DeleteHouseDialog
          open={!!deletingHouse}
          onOpenChange={(open) => {
            if (!open) setDeletingHouse(null);
          }}
          house={deletingHouse}
          onSuccess={() => setDeletingHouse(null)}
        />
      )}
      {flockFormHouse && (
        <FlockForm
          open={!!flockFormHouse}
          onOpenChange={(open) => {
            if (!open) setFlockFormHouse(null);
          }}
          farmId={farmId}
          houseId={flockFormHouse.id}
          houseName={flockFormHouse.name}
        />
      )}
      <RecordChooserDialog
        open={recordChooserOpen}
        onOpenChange={setRecordChooserOpen}
        farmId={farmId}
        flocks={flockList.filter((f) => !todayStatuses[f.id]?.exists)}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════ */

function mapAlertKind(type: string | undefined) {
  if (!type) return "production" as const;
  const t = type.toLowerCase();
  if (t.includes("feed")) return "feed" as const;
  if (t.includes("mort") || t.includes("health") || t.includes("disease"))
    return "mortality" as const;
  if (t.includes("vaccin")) return "vaccine" as const;
  if (t.includes("water")) return "water" as const;
  return "production" as const;
}

function mapActivityKind(recordType: string | undefined) {
  if (!recordType) return "eggs" as const;
  const t = recordType.toLowerCase();
  if (t.includes("egg") || t.includes("production")) return "eggs" as const;
  if (t.includes("feed") || t.includes("daily")) return "feed" as const;
  if (t.includes("mortality")) return "mortality" as const;
  if (t.includes("vaccin")) return "vaccine" as const;
  if (t.includes("expense") || t.includes("sale")) return "expense" as const;
  return "eggs" as const;
}

function sampleSpark(
  length: number,
  base: number,
  volatility: number,
  trendingUp = false,
): number[] {
  const arr: number[] = [];
  for (let i = 0; i < length; i++) {
    const drift = trendingUp ? i * base * 0.002 : -i * base * 0.001;
    arr.push(base + drift + (Math.random() - 0.5) * base * volatility);
  }
  return arr;
}

function sampleTrend(days: number) {
  const dates: string[] = [];
  const production: number[] = [];
  const mortality: number[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(
      d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    );
    production.push(9500 + Math.random() * 3000);
    mortality.push(1.4 + Math.random() * 1.4);
  }
  return { dates, production, mortality };
}
