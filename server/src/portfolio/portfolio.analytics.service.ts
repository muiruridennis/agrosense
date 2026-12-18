// portfolio/portfolio.analytics.service.ts
//
// GET /dashboard/analytics: production, mortality and feed for ANY period,
// compared with the period before it, optionally narrowed to one farm or flock.
//
// Why a separate service from PortfolioService: the summary answers "what needs
// me right now" with fixed windows; this answers "how did the period go", and
// is driven by the period selector. Both read the same approved-record source
// (FlockRecordsService) and apply the same like-for-like rule.
//
// Access: the caller sees exactly the farms they are a member of, the same
// rule as the summary. A farm or flock outside that set is refused, never
// silently empty.

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { FarmMembersService } from '../farm-members/farm-members.service';
import { Flock } from '../flock/entities/flock.entity';
import { FlockService } from '../flock/flock.service';
import {
  FlockCapability,
  FlockStatus,
  FLOCK_CAPABILITIES,
} from '../flock/enums';
import { FlockRecordsService } from '../flock-records/flock-records.service';
import { EGGS_PER_TRAY } from '../flock-records/entities/egg-collection.entity';
import {
  todayInFarmTimezone,
  toDayString,
} from '../common/utils/farm-date.util';

import {
  buildDaySeries,
  estimateMortalityRatePct,
  feedGramsPerBirdDay,
  likeForLikeChangePct,
  round,
  safeNumber,
  seriesByFlock,
  toDayKey,
  totalOf,
  type DailyRow,
  type FlockPlacement,
} from './portfolio.aggregate';
import type {
  DailyFeedRow,
  DailyProductionRow,
} from './types/portfolio.internal.types';
import {
  daysInRange,
  InvalidPeriodError,
  resolvePeriod,
  type RawPeriodQuery,
} from './portfolio.period';
import { screenEggRows } from './portfolio.plausibility';
import { PortfolioQueries } from './portfolio.queries';
import type {
  AnalyticsFlockRow,
  AnalyticsMetric,
  AnalyticsSection,
  DashboardAnalytics,
  PortfolioScope,
  SuspectEggDay,
} from './types/portfolio.types';

export interface AnalyticsQuery extends RawPeriodQuery {
  farmId?: string;
  flockId?: string;
}

const ALL_STATUSES = [
  FlockStatus.ACTIVE,
  FlockStatus.SUSPENDED,
  FlockStatus.CLOSED,
];

@Injectable()
export class PortfolioAnalyticsService {
  private readonly logger = new Logger(PortfolioAnalyticsService.name);

  constructor(
    private readonly farmMembersService: FarmMembersService,
    private readonly flockService: FlockService,
    private readonly flockRecordsService: FlockRecordsService,
    private readonly queries: PortfolioQueries,
  ) {}

  async getAnalytics(
    userId: string,
    query: AnalyticsQuery,
  ): Promise<DashboardAnalytics> {
    // 1. Period first: a bad request should fail before any database work.
    const resolved = this.resolve(query, todayInFarmTimezone());

    // 2. Scope: only farms this user is a member of.
    const memberships =
      await this.farmMembersService.findAccessibleFarms(userId);

    if (
      query.farmId &&
      !memberships.some(({ farm }) => farm?.id === query.farmId)
    ) {
      throw new ForbiddenException('You do not have access to this farm');
    }

    const scoped = query.farmId
      ? memberships.filter(({ farm }) => farm?.id === query.farmId)
      : memberships;

    const farmNames = new Map<string, string>(
      scoped.map(
        ({ farm }) =>
          [farm.id as string, (farm.name ?? 'Unnamed Farm') as string] as const,
      ),
    );
    const scope: PortfolioScope = query.farmId
      ? {
          kind: 'farm',
          farmId: query.farmId,
          farmName: farmNames.get(query.farmId) ?? null,
        }
      : { kind: 'portfolio', farmId: null, farmName: null };

    const base = {
      generatedAt: new Date().toISOString(),
      scope,
      filters: { flockId: query.flockId ?? null },
      period: {
        ...resolved.period,
        preset: resolved.preset,
        includesToday: resolved.includesToday,
      },
      comparison: resolved.comparison,
      eggsPerTray: EGGS_PER_TRAY,
    };

    const emptyMetric: AnalyticsMetric = {
      current: null,
      previous: null,
      changePct: null,
      rawChangePct: null,
      changeBasis: 'per_reported_day',
    };

    if (scoped.length === 0) {
      return {
        ...base,
        totals: {
          eggs: emptyMetric,
          mortality: { ...emptyMetric, ratePct: null },
          feedKg: emptyMetric,
        },
        series: { current: [], previous: [] },
        byFlock: [],
        suspectDays: [],
        unavailable: [],
      };
    }

    // 3. Flocks that existed at any point in either window.
    const farmIds = scoped.map(({ farm }) => farm.id);
    const everyFlock = await this.flockService.getFlocksForFarms(
      farmIds,
      ALL_STATUSES,
    );
    const earliest = resolved.comparison.from;

    const flocks = everyFlock.filter((flock) => {
      const farmId = flock.house?.farmId;
      if (!farmId || !farmNames.has(farmId)) return false;
      if (query.flockId && flock.id !== query.flockId) return false;

      // A flock closed before the comparison window began has nothing to report.
      const closedOn = this.closedOn(flock);
      return closedOn === null || closedOn >= earliest;
    });

    if (query.flockId && flocks.length === 0) {
      throw new NotFoundException('Flock not found in your farms');
    }

    const placements: FlockPlacement[] = flocks.map((flock) => ({
      id: flock.id,
      placedOn: toDayString(flock.placementDate),
      closedOn: this.closedOn(flock),
      isEgg: this.canLayEggs(flock),
    }));
    const eggFlockIds = new Set(
      placements.filter((p) => p.isEgg).map((p) => p.id),
    );
    const flockIds = flocks.map((flock) => flock.id);

    // 4. Records. Production is the core and may fail the request; feed is an
    //    extra and degrades to "unavailable" without taking the rest down.
    const unavailable: AnalyticsSection[] = [];
    const { period, comparison } = resolved;

    const [currentRows, previousRows, currentFeed, previousFeed] =
      await Promise.all([
        this.flockRecordsService.getDailyProductionAggregates(
          farmIds,
          flockIds,
          period.from,
          period.to,
        ),
        this.flockRecordsService.getDailyProductionAggregates(
          farmIds,
          flockIds,
          comparison.from,
          comparison.to,
        ),
        this.feed(flockIds, period.from, period.to),
        this.feed(flockIds, comparison.from, comparison.to),
      ]);

    const feedFailed = currentFeed === null || previousFeed === null;
    if (feedFailed) unavailable.push('feed');

    // 5. Rows → metric rows.
    const split = (rows: readonly DailyProductionRow[]) => {
      const eggs: DailyRow[] = [];
      const mortality: DailyRow[] = [];
      let unreadable = 0;

      for (const row of rows) {
        const date = toDayKey(row.date);
        if (date === null) {
          unreadable += 1;
          continue;
        }
        // eggs === null: the record has no egg collection. Not logged, not zero.
        if (eggFlockIds.has(row.flockId) && row.eggs !== null) {
          eggs.push({
            flockId: row.flockId,
            date,
            value: safeNumber(row.eggs),
          });
        }
        mortality.push({
          flockId: row.flockId,
          date,
          value: safeNumber(row.mortality),
        });
      }

      if (unreadable > 0) {
        this.logger.warn(
          `Analytics dropped ${unreadable} production row(s) with an unreadable date`,
        );
      }

      return { eggs, mortality };
    };
    const toFeedRows = (rows: DailyFeedRow[] | null): DailyRow[] =>
      (rows ?? []).map((row) => ({
        flockId: row.flockId,
        date: row.date,
        value: row.feedKg,
      }));

    const now = split(currentRows);
    const before = split(previousRows);

    // Screen impossible egg counts out of the series, totals and changePct.
    // They are reported in `suspectDays` so the UI can explain the gap.
    const birdsByFlock = new Map(
      flocks.map((flock) => [flock.id, safeNumber(flock.currentCount)] as const),
    );
    const flockNames = new Map(
      flocks.map((flock) => [flock.id, flock.name ?? null] as const),
    );
    const screenedNow = screenEggRows(now.eggs, birdsByFlock);
    const screenedBefore = screenEggRows(before.eggs, birdsByFlock);
    now.eggs = screenedNow.kept;
    before.eggs = screenedBefore.kept;

    const suspectDays: SuspectEggDay[] = [
      ...screenedNow.suspect.map((day) => ({
        ...day,
        flockName: flockNames.get(day.flockId) ?? null,
        window: 'current' as const,
      })),
      ...screenedBefore.suspect.map((day) => ({
        ...day,
        flockName: flockNames.get(day.flockId) ?? null,
        window: 'previous' as const,
      })),
    ];
    const nowFeed = toFeedRows(currentFeed);
    const beforeFeed = toFeedRows(previousFeed);

    // 6. Day-by-day series.
    const series = {
      current: buildDaySeries({
        days: daysInRange(period.from, period.to),
        flocks: placements,
        eggs: now.eggs,
        mortality: now.mortality,
        feed: nowFeed,
      }),
      previous: buildDaySeries({
        days: daysInRange(comparison.from, comparison.to),
        flocks: placements,
        eggs: before.eggs,
        mortality: before.mortality,
        feed: beforeFeed,
      }),
    };

    // 7. Totals with like-for-like change.
   const metric = (
  current: DailyRow[],
  previous: DailyRow[],
): AnalyticsMetric => {
  const currentSeries = seriesByFlock(current);
  const previousSeries = seriesByFlock(previous);
  const currentTotal = totalOf(currentSeries);
  const previousTotal = totalOf(previousSeries);

  return {
    current: currentTotal,
    previous: previousTotal,
    changePct: likeForLikeChangePct(currentSeries, previousSeries),
    rawChangePct:
      currentTotal !== null && previousTotal !== null && previousTotal > 0
        ? round(((currentTotal - previousTotal) / previousTotal) * 100, 1)
        : null,
    changeBasis: 'per_reported_day',
  };
};

    const eggs = metric(now.eggs, before.eggs);
    const mortality = metric(now.mortality, before.mortality);
  const feedKg: AnalyticsMetric = feedFailed
  ? {
      current: null,
      previous: null,
      changePct: null,
      rawChangePct: null,
      changeBasis: 'per_reported_day',
    }
  : metric(nowFeed, beforeFeed);

    // 8. Per flock, for the comparison chart.
    const byFlock = this.flockRows(flocks, farmNames, {
      eggs: seriesByFlock(now.eggs),
      mortality: seriesByFlock(now.mortality),
      feed: seriesByFlock(nowFeed),
    });

    const birdsReporting = byFlock
      .filter((row) => row.mortality !== null)
      .reduce((sum, row) => sum + row.birds, 0);
      

    return {
      ...base,
      totals: {
        eggs,
        mortality: {
          ...mortality,
          ratePct: estimateMortalityRatePct(mortality.current, birdsReporting),
        },
        feedKg,
      },
      series,
      byFlock,
      suspectDays,
      unavailable,
    };
  }

  // ─── helpers ──────────────────────────────────────────────────────────

  private resolve(query: AnalyticsQuery, today: string) {
    try {
      return resolvePeriod(query, today);
    } catch (error) {
      if (error instanceof InvalidPeriodError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  private async feed(
    flockIds: string[],
    from: string,
    to: string,
  ): Promise<DailyFeedRow[] | null> {
    try {
      return await this.queries.loadDailyFeed(flockIds, from, to);
    } catch (error) {
      this.logger.error(
        `Analytics feed failed (${from}..${to})`,
        error instanceof Error ? error.stack : String(error),
      );
      return null;
    }
  }

  private canLayEggs(flock: Flock): boolean {
    return Boolean(
      FLOCK_CAPABILITIES[flock.type]?.includes(FlockCapability.EGG_PRODUCTION),
    );
  }

  /** The last day a flock was open, or null while it still is. */
  private closedOn(flock: Flock): string | null {
    const closedAt = (flock as Flock & { closedAt?: Date | string | null })
      .closedAt;
    return closedAt ? toDayString(closedAt) : null;
  }

  private flockRows(
    flocks: Flock[],
    farmNames: Map<string, string>,
    windows: {
      eggs: ReturnType<typeof seriesByFlock>;
      mortality: ReturnType<typeof seriesByFlock>;
      feed: ReturnType<typeof seriesByFlock>;
    },
  ): AnalyticsFlockRow[] {
    return flocks
      .map((flock): AnalyticsFlockRow => {
        const farmId = flock.house?.farmId ?? '';
        const birds = safeNumber(flock.currentCount);
        const eggs = windows.eggs.get(flock.id);
        const mortality = windows.mortality.get(flock.id);
        const feed = windows.feed.get(flock.id);
        const days = new Set<string>([
          ...(eggs?.days ?? []),
          ...(mortality?.days ?? []),
          ...(feed?.days ?? []),
        ]);

        return {
          flockId: flock.id,
          flockName: flock.name ?? null,
          flockType: String(flock.type),
          farmId,
          farmName: farmNames.get(farmId) ?? 'Unnamed Farm',
          status: String(flock.status),
          birds,
          eggs: eggs ? eggs.total : null,
          mortality: mortality ? mortality.total : null,
          mortalityRatePct: estimateMortalityRatePct(
            mortality ? mortality.total : null,
            birds,
          ),
          feedKg: feed ? round(feed.total, 1) : null,
          feedGramsPerBirdDay: feedGramsPerBirdDay(
            feed ? feed.total : null,
            birds,
            feed ? feed.days.size : 0,
          ),
          daysReporting: days.size,
        };
      })
      .sort(
        (a, b) =>
          b.daysReporting - a.daysReporting ||
          (a.flockName ?? '').localeCompare(b.flockName ?? ''),
      );
  }
}