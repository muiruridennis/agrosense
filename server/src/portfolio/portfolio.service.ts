// portfolio/portfolio.service.ts

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';

import {
  InvalidPeriodError,
  resolvePeriod,
  type RawPeriodQuery,
} from './portfolio.period';

import { Farm } from '../farms/entities/farm.entity';
import { FarmsService } from '../farms/farms.service';
import { FarmMembersService } from '../farm-members/farm-members.service';
import {
  FarmMember,
  FarmMemberRole,
} from '../farm-members/entities/farm-member.entity';
import { PoultryHousesService } from '../poultry-houses/poultry-houses.service';
import type { PoultryHouse } from '../poultry-houses/entities/poultry-house.entity';
import { HouseStatus } from '../poultry-houses/enums';

import { FlockService } from '../flock/flock.service';
import { Flock } from '../flock/entities/flock.entity';
import {
  FlockCapability,
  FlockStatus,
  FLOCK_CAPABILITIES,
} from '../flock/enums';
import { FlockRecordsService } from '../flock-records/flock-records.service';
import { EGGS_PER_TRAY } from '../flock-records/entities/egg-collection.entity';
import { FinanceReportsService } from '../finance/finance-reports.service';
import { FlockAnalyticsService } from '../flock-analytics/flock-analytics.service';
import { FarmFlockPerformanceService } from '../farm-flock-performance/farm-flock-performance.service';
import { InsightSeverity, SEVERITY_RANK } from '../insight/insight.types';
import {
  addDays,
  daysBetween,
  todayInFarmTimezone,
  toDayString,
} from '../common/utils/farm-date.util';

import { HealthAlertsService } from '../health/services/health-alerts.service';
import { HealthIncidentsService } from '../health/services/health-incidents.service';
import { TreatmentsService } from '../health/services/treatments.service';
import type { HealthActor } from '../health/health-permissions';
import { IncidentStatus } from '../health/enums/health.enums';
import { InventoryService } from '../inventory/inventory.service';
import { StockAlertType, StockCategory } from '../inventory/enums/stock.enums';

import {
  FARM_STATE_ORDER,
  FEED_LIMIT,
  FLOCK_STATE_ORDER,
  HEALTH_PAGE_LIMIT,
  INVENTORY_ALERT_LIMIT,
  MIN_ACTION_RANK,
  OPEN_FLOCK_STATUSES,
  OVERDUE_HIGH_DAYS,
  PRODUCTION_WINDOW_DAYS,
  RECEIVABLES_LIMIT,
  RECORDS_GAP_PATTERNS,
  SEVERITY_ORDER,
  SOURCE_CONCURRENCY,
  SOURCE_PRIORITY,
  SOURCE_TO_SIGNAL,
  TOP_DEBTORS_LIMIT,
  INCIDENT_ESCALATE_AFTER_DAYS,
} from './portfolio.constants';
import type {
  DailyProductionRow,
  FarmFlockPerformance,
  FarmOverview,
  FarmRow,
  FinanceSummary,
  FlockPerformance,
  HealthLoadResult,
  InventoryLoadResult,
  LastRecordInfo,
  MissingRow,
  PerformanceConcern,
  PortfolioAttentionItem,
  PortfolioFarmBreakdown,
  PortfolioFinanceResult,
  PortfolioHealth,
  SourceName,
  UnavailableSection,
  WindowTotals,
} from './types/portfolio.internal.types';
import { PortfolioQueries } from './portfolio.queries';
import type {
  EggTrayBreakdown,
  FarmState,
  FlockBreakdownResponse,
  FlockBreakdownRow,
  FlockBreakdownState,
  PortfolioNote,
  PortfolioReason,
  PortfolioResponse,
  PortfolioScope,
  PortfolioSignal,
  ProductionSection,
} from './types/portfolio.types';
import { mapWithConcurrency } from './utils/portfolio.utils';

@Injectable()
export class PortfolioService {
  private readonly logger = new Logger(PortfolioService.name);

  constructor(
    private readonly farmsService: FarmsService,

    /**
     * Used by the farm-LESS summary only, which needs every farm the user can
     * see plus their role on each. Single-farm routes are protected by
     * FarmAccessGuard and receive the verified member instead.
     */
    private readonly farmMembersService: FarmMembersService,

    private readonly poultryHousesService: PoultryHousesService,

    private readonly flockService: FlockService,

    /**
     * Canonical performance engine.
     *
     * Portfolio does NOT calculate performance.
     */
    private readonly flockPerformanceService: FarmFlockPerformanceService,

    /** Egg totals and "who logged yesterday". Portfolio never queries records directly. */
    private readonly flockRecordsService: FlockRecordsService,

    /**
     * Finance owns the accrual rules (stock purchases are not expenses, stock
     * usage is). Portfolio reuses its per-farm summary instead of re-deriving
     * money, so portfolio figures always equal the farm finance pages.
     */
    private readonly financeReportsService: FinanceReportsService,

    private readonly healthAlertsService: HealthAlertsService,

    private readonly healthIncidentsService: HealthIncidentsService,

    private readonly treatmentsService: TreatmentsService,

    private readonly inventoryService: InventoryService,

    /** Per-flock egg trends for the production section. */
    private readonly flockAnalyticsService: FlockAnalyticsService,

    /** The two raw aggregates no owning service exposes yet. */
    private readonly queries: PortfolioQueries,
  ) {}

  async getSummary(
    userId: string,
    farmId?: string,
    periodQuery?: RawPeriodQuery,
  ): Promise<PortfolioResponse> {
    const allMemberships = (
      await this.farmMembersService.findAccessibleFarms(userId)
    ).filter((membership) => !!membership.farm);

    if (!allMemberships.length) {
      if (farmId) {
        throw new ForbiddenException('You do not have access to this farm');
      }
      return this.emptyPortfolioResponse(null);
    }

    const memberships = farmId
      ? allMemberships.filter(({ farm }) => farm.id === farmId)
      : allMemberships;

    if (farmId && memberships.length === 0) {
      throw new ForbiddenException('You do not have access to this farm');
    }

    const farmIds = memberships.map(({ farm }) => farm.id);
    const openFlocks = await this.flockService.getFlocksForFarms(
      farmIds,
      OPEN_FLOCK_STATUSES,
    );
    const flocksByFarm = this.groupFlocksByFarm(openFlocks, farmIds);
    const flocksInScope = [...flocksByFarm.values()].flat();
    const flockNameById = new Map<string, string | null>(
      flocksInScope.map((flock) => [flock.id, flock.name ?? null] as const),
    );
    const today = todayInFarmTimezone();
    const asOfDate = addDays(today, -1);
    // Null unless the caller chose a period: finance then keeps its month-to-date default.
    const financeWindows = this.resolveFinanceWindows(periodQuery, today);

    const [
      performanceResult,
      missingResult,
      lastRecordResult,
      healthResult,
      financeResult,
      inventoryResult,
      productionResult,
    ] = await Promise.allSettled([
      this.flockPerformanceService.evaluateFarms(farmIds, flocksByFarm),
      this.flockRecordsService.getPortfolioMissingRecords(farmIds, asOfDate),
      this.flockRecordsService.getLastRecordDatesForFlocks(
        flocksInScope.map((flock) => flock.id),
      ),
      this.loadHealth(memberships, userId, today, asOfDate),
      this.loadPortfolioFinance(memberships, financeWindows),
      this.loadInventory(memberships),
      this.loadProduction(memberships, flocksByFarm, today),
    ]);

    const unavailable: UnavailableSection[] = [];
    const performances = this.settledValue(
      performanceResult,
      unavailable,
      'insights',
    );
    const missing = this.settledValue(missingResult, unavailable, 'records');
    const health = this.settledValue(healthResult, unavailable, 'health');
    const finance = this.settledValue(financeResult, unavailable, 'finance');

    const inventory = this.settledValue(
      inventoryResult,
      unavailable,
      'inventory',
    );
    const production = this.settledValue(
      productionResult,
      unavailable,
      'production',
    );

    // Enrichment only (last record dates). Failing to load it must not hide
    // the dashboard, it just means days-since-record cannot be shown.
    let lastRecordRows: Array<LastRecordInfo & { flockId: string }> = [];
    if (lastRecordResult.status === 'fulfilled') {
      lastRecordRows = lastRecordResult.value;
    } else {
      this.logger.warn(
        `Portfolio last-record dates unavailable: ${
          lastRecordResult.reason instanceof Error
            ? lastRecordResult.reason.message
            : String(lastRecordResult.reason)
        }`,
      );
    }
    const lastRecordByFlock = new Map<string, LastRecordInfo>(
      lastRecordRows.map((row) => [row.flockId, row] as const),
    );

    const performanceByFarm = new Map(
      (performances ?? []).map(
        (performance) => [performance.farmId, performance] as const,
      ),
    );

    const missingByFarm = new Map<string, MissingRow[]>();
    for (const row of missing ?? []) {
      const rows = missingByFarm.get(row.farmId) ?? [];
      rows.push(row);
      missingByFarm.set(row.farmId, rows);
    }

    const healthByFarm: HealthLoadResult['byFarm'] =
      health?.byFarm ?? new Map();

    const inventoryByFarm: InventoryLoadResult['byFarm'] =
      inventory?.byFarm ?? new Map();

    const needsAction: PortfolioSignal[] = [];
    const dataGaps: PortfolioSignal[] = [];

    for (const { farm } of memberships) {
      const flocksPerformance =
        performanceByFarm.get(farm.id)?.flocksPerformance ?? [];

      needsAction.push(
        ...this.buildInsightActionSignals(farm, flocksPerformance),
      );

      const farmGaps = this.buildDataGapSignals(
        farm,
        flocksPerformance,
        missingByFarm.get(farm.id) ?? [],
        lastRecordByFlock,
        today,
        asOfDate,
        flockNameById,
      );

      // Health raises its own "no records" alert. It is the same problem, so it
      // is recorded as a corroborating source, not shown as a second signal.
      const healthGapFlocks = healthByFarm.get(farm.id)?.recordsGapFlockIds;
      for (const gap of farmGaps) {
        if (
          gap.key.endsWith(':records') &&
          gap.flockId &&
          healthGapFlocks?.has(gap.flockId) &&
          !gap.sources.includes('health')
        ) {
          gap.sources.push('health');
        }
      }

      dataGaps.push(...farmGaps);

      needsAction.push(...(healthByFarm.get(farm.id)?.signals ?? []));
      needsAction.push(...(inventoryByFarm.get(farm.id) ?? []));
      needsAction.push(...(finance?.signalsByFarm.get(farm.id) ?? []));
    }

    const orderedNeedsAction = this.orderNeedsAction(
      this.dedupeSignals(needsAction),
    );
    const orderedDataGaps = this.orderDataGaps(this.dedupeSignals(dataGaps));

    const farms: FarmRow[] = memberships
      .map(({ farm, role }): FarmRow => {
        const farmFlocks = flocksByFarm.get(farm.id) ?? [];
        const performance = performanceByFarm.get(farm.id);
        const actions = orderedNeedsAction.filter(
          (signal) => signal.farmId === farm.id,
        );
        const gaps = orderedDataGaps.filter(
          (signal) => signal.farmId === farm.id,
        );

        // Sources that could not be checked for THIS farm.
        const sourcesUnavailable: SourceName[] = [];
        if (
          farmFlocks.length > 0 &&
          (unavailable.includes('insights') || !performance)
        ) {
          sourcesUnavailable.push('insights');
        }
        if (unavailable.includes('records')) sourcesUnavailable.push('records');
        if (
          unavailable.includes('health') ||
          health?.failedFarmIds.has(farm.id)
        ) {
          sourcesUnavailable.push('health');
        }
        if (
          unavailable.includes('inventory') ||
          inventory?.failedFarmIds.has(farm.id)
        ) {
          sourcesUnavailable.push('inventory');
        }
        const financeEligible =
          role === FarmMemberRole.OWNER || role === FarmMemberRole.MANAGER;
        if (
          financeEligible &&
          (unavailable.includes('finance') ||
            finance?.failedFarmIds.has(farm.id))
        ) {
          sourcesUnavailable.push('finance');
        }

        // Flocks that failed evaluation count as unassessable.
        const assessable = (performance?.flocksPerformance ?? []).filter(
          (flock) => flock.assessable,
        ).length;
        const unassessable = Math.max(0, farmFlocks.length - assessable);
        const materialDataGap = gaps.some((gap) => gap.severity !== 'low');

        let state: FarmState;
        if (farmFlocks.length === 0) {
          state = 'idle';
        } else if (actions.some((signal) => signal.severity === 'critical')) {
          // Real actions win: a farm we could only partly evaluate is still
          // "critical" when a critical stock, health or finance signal exists.
          state = 'critical';
        } else if (actions.length > 0) {
          state = 'attention';
        } else if (
          !performance ||
          performance.performance.evaluatedFlocks === 0
        ) {
          state = 'unavailable';
        } else if (
          unassessable > 0 ||
          materialDataGap ||
          sourcesUnavailable.length > 0
        ) {
          // Never "healthy" on the strength of "nothing detected" alone.
          state = 'data_incomplete';
        } else {
          state = 'healthy';
        }

        // topSignal comes from the SAME ordered lists that decided `state`.
        const top = actions[0] ?? gaps[0] ?? null;
        const topSignal: FarmRow['topSignal'] = top
          ? {
              title: top.title,
              severity: top.severity,
              source: top.source,
              reason: top.reason,
            }
          : sourcesUnavailable.length > 0
            ? {
                title: 'Some checks could not be run',
                severity: 'low',
                source: SOURCE_TO_SIGNAL[sourcesUnavailable[0]],
                reason: 'missing_data',
              }
            : null;

        let lastRecordDate: string | null = null;
        for (const flock of farmFlocks) {
          // Same meaning as the insight engine: last SUBMITTED/APPROVED record.
          const date = lastRecordByFlock.get(flock.id)?.lastSubmittedDate;
          if (date && (!lastRecordDate || date > lastRecordDate)) {
            lastRecordDate = date;
          }
        }

        return {
          farmId: farm.id,
          name: farm.name ?? 'Unnamed Farm',
          state,
          openFlocks: farmFlocks.length,
          liveBirds: this.sumBirds(farmFlocks),
          unassessableFlocks: unassessable,
          needsActionCount: actions.length,
          dataGapCount: gaps.length,
          topSignal,
          sourcesUnavailable,
          lastRecordDate,
          activeWithdrawalCount:
            healthByFarm.get(farm.id)?.activeWithdrawalCount ?? 0,
          operatingProfit: finance?.operatingProfitByFarm.get(farm.id) ?? null,
        };
      })
      .sort(
        (a, b) =>
          FARM_STATE_ORDER[a.state] - FARM_STATE_ORDER[b.state] ||
          a.name.localeCompare(b.name),
      );

    const notes: PortfolioNote[] = [];
    if (unavailable.length > 0) notes.push('sections_unavailable');
    if (finance?.partial) notes.push('finance_partial');
    if (finance?.profitReason) notes.push('no_costs_recorded');
    if (
      finance &&
      (finance.costsQuality.status === 'partial' ||
        (finance.costsQuality.status === 'unavailable' &&
          finance.costsQuality.coverage === 0))
    ) {
      notes.push('feed_not_costed');
    }
    if (
      farms.some((farm) =>
        farm.sourcesUnavailable.some((source) => !unavailable.includes(source)),
      )
    ) {
      notes.push('source_partial');
    }
    if (
      (health?.truncatedFarmIds.size ?? 0) > 0 ||
      (inventory?.truncatedFarmIds.size ?? 0) > 0 ||
      (finance?.truncatedFarmIds.size ?? 0) > 0
    ) {
      notes.push('source_truncated');
    }

    const eligibleMemberships = memberships.filter(
      ({ role }) =>
        role === FarmMemberRole.OWNER || role === FarmMemberRole.MANAGER,
    );

    const money =
      eligibleMemberships.length === 0
        ? null
        : finance
          ? {
              currency: 'KES' as const,
              basis: 'accrual' as const,
              periodMode: finance.periodMode,
              period: finance.period,
              revenue: finance.revenue,
              costs: finance.costs,
              operatingProfit: finance.operatingProfit,
              profitReason: finance.profitReason,
              receivablesOutstanding: finance.receivablesOutstanding,
              overdueReceivables: finance.overdueReceivables,
              overdueBuyerCount: finance.overdueBuyerCount,
              oldestOverdueDays: finance.oldestOverdueDays,
              topDebtors: finance.topDebtors,
              farmsIncluded: finance.farmsIncluded,
              farmsTotal: memberships.length,
              costsQuality: finance.costsQuality,
              previous:
                finance.previousPartial || finance.previousCosts === 0
                  ? null
                  : {
                      period: finance.previousPeriod,
                      revenue: finance.previousRevenue,
                      costs: finance.previousCosts,
                      operatingProfit: finance.previousOperatingProfit,
                    },
              change: finance.previousPartial ? null : finance.change,
            }
          : null;

    const scopedFarm = farmId ? memberships[0].farm : null;
    const scope: PortfolioScope = {
      kind: farmId ? 'farm' : 'portfolio',
      farmId: farmId ?? null,
      farmName: scopedFarm?.name ?? null,
    };

    return {
      generatedAt: new Date().toISOString(),
      scope,
      unavailable,
      needsAction: {
        totalCount: orderedNeedsAction.length,
        items: orderedNeedsAction.slice(0, FEED_LIMIT),
      },
      dataGaps: {
        totalCount: orderedDataGaps.length,
        flocksAffected: new Set(
          orderedDataGaps
            .map((signal) => signal.flockId)
            .filter((id): id is string => id !== null),
        ).size,
        items: orderedDataGaps.slice(0, FEED_LIMIT),
        asOfDate,
      },
      money,
      production: production ?? null,
      farms,
      notes,
    };
  }

  // --------------------------------------------------------------------------
  // Data gaps: one signal per flock for "records", whoever noticed it
  // --------------------------------------------------------------------------

  /**
   * The records adapter ("no record yesterday") and the insight engine's
   * stale-records / insufficient-history findings describe ONE problem, so they
   * are merged here into one signal per flock under the `records` topic.
   *
   * Severity is the engine's own (it owns the staleness thresholds); Portfolio
   * adds no thresholds of its own. Days since the last record are for display
   * only. Quality findings (e.g. repeated values) are a different problem and
   * stay separate under `data_quality`.
   */
  private buildDataGapSignals(
    farm: Farm,
    flocksPerformance: FlockPerformance[],
    missingRows: MissingRow[],
    lastRecordByFlock: Map<string, LastRecordInfo>,
    today: string,
    asOfDate: string,
    flockNameById: Map<string, string | null>,
  ): PortfolioSignal[] {
    const signals: PortfolioSignal[] = [];

    const staleByFlock = new Map<
      string,
      { flock: FlockPerformance; concern: PerformanceConcern }
    >();

    for (const flock of flocksPerformance) {
      for (const concern of flock.allConcerns) {
        if (concern.kind === 'quality') {
          signals.push(
            this.insightToSignal(farm, flock, concern, 'missing_data'),
          );
          continue;
        }

        if (concern.kind !== 'data') continue;

        const current = staleByFlock.get(flock.flockId);
        if (
          !current ||
          SEVERITY_RANK[concern.severity] >
            SEVERITY_RANK[current.concern.severity]
        ) {
          staleByFlock.set(flock.flockId, { flock, concern });
        }
      }
    }

    const missingByFlock = new Map(
      missingRows.map((row) => [row.flockId, row] as const),
    );
    const flockIds = new Set([
      ...staleByFlock.keys(),
      ...missingByFlock.keys(),
    ]);

    for (const flockId of flockIds) {
      const stale = staleByFlock.get(flockId);
      const missingRow = missingByFlock.get(flockId);
      const flockPerformance =
        stale?.flock ??
        flocksPerformance.find((entry) => entry.flockId === flockId);

      const neverLogged = missingRow?.neverLogged === true;

      // Two different dates exist. The insight engine only sees SUBMITTED and
      // APPROVED records; records still in DRAFT/FLAGGED do not count for it.
      // Staleness is measured on the engine's date so the title, the severity
      // and the engine's own evidence text always agree.
      const lastInfo = lastRecordByFlock.get(flockId) ?? null;
      const submitted = lastInfo?.lastSubmittedDate ?? null;
      const saved = lastInfo?.lastRecordDate ?? null;
      const unsubmittedNewer = !!saved && (!submitted || saved > submitted);
      const days = submitted
        ? Math.max(0, daysBetween(submitted, today))
        : null;
      const dayLabel =
        days === null ? '' : `${days} day${days === 1 ? '' : 's'}`;

      const severity: PortfolioSignal['severity'] = stale
        ? this.toSignalSeverity(stale.concern.severity)
        : neverLogged
          ? 'medium'
          : 'low';

      const reason: PortfolioReason = neverLogged
        ? 'missing_data'
        : flockPerformance && !flockPerformance.assessable
          ? 'insufficient_history'
          : 'stale_records';

      const title = neverLogged
        ? 'Flock has never logged a record'
        : submitted === null && saved !== null
          ? 'Records saved but not submitted'
          : days !== null && days > 0
            ? unsubmittedNewer
              ? `No submitted records for ${dayLabel}`
              : `No records for ${dayLabel}`
            : (stale?.concern.title ?? 'Daily flock record is missing');

      let description = neverLogged
        ? 'This flock has no daily records yet, so AgroSense cannot assess it.'
        : submitted === null && saved !== null
          ? `Records saved up to ${saved} are not yet submitted or approved, so AgroSense cannot assess this flock.`
          : (stale?.concern.description ??
            (submitted
              ? `Last record was on ${submitted}. No record for ${asOfDate}.`
              : `No record for ${asOfDate}.`));

      if (!neverLogged && submitted && unsubmittedNewer) {
        description += ` Records saved up to ${saved} are not yet submitted or approved.`;
      }

      signals.push({
        key: `${farm.id}:${flockId}:-:records`,
        lane: 'data_gap',
        source: missingRow ? 'records' : 'insight',
        sources: [
          ...(missingRow ? (['records'] as const) : []),
          ...(stale ? (['insight'] as const) : []),
        ],
        farmId: farm.id,
        farmName: farm.name ?? 'Unnamed Farm',
        flockId,
        flockName:
          flockPerformance?.flockName ??
          missingRow?.name ??
          flockNameById.get(flockId) ??
          null,
        severity,
        reason,
        title,
        description,
        detectedAt: new Date().toISOString(),
        dataThrough: submitted,
        deepLink: { farmId: farm.id, flockId },
      });
    }

    return signals;
  }

  private groupFlocksByFarm(
    flocks: Flock[],
    farmIds: string[],
  ): Map<string, Flock[]> {
    const grouped = new Map<string, Flock[]>(farmIds.map((id) => [id, []]));

    for (const flock of flocks) {
      const farmId = flock.house?.farmId;

      if (farmId) {
        grouped.get(farmId)?.push(flock);
      }
    }

    return grouped;
  }

  private toIsoString(
    value: Date | string | null | undefined,
    fallback: Date | string | null | undefined,
  ): string {
    for (const candidate of [value, fallback]) {
      if (!candidate) continue;

      const date = candidate instanceof Date ? candidate : new Date(candidate);

      if (Number.isFinite(date.getTime())) {
        return date.toISOString();
      }
    }

    return new Date().toISOString();
  }

  private round(value: number, decimals: number): number {
    const factor = 10 ** decimals;

    return Math.round((value + Number.EPSILON) * factor) / factor;
  }

  /** Read a field from a DTO whose exact type this service does not own. */
  private field<T>(source: unknown, key: string): T | undefined {
    return (source as Record<string, unknown> | null | undefined)?.[key] as
      | T
      | undefined;
  }

  /** True when a paginated source says it has more rows than it returned. */
  private isTruncated(page: unknown): boolean {
    const data = this.field<unknown[]>(page, 'data');
    const meta = this.field<{ total?: number }>(page, 'meta');

    return typeof meta?.total === 'number' && meta.total > (data?.length ?? 0);
  }

  private toSignalSeverity(
    severity: InsightSeverity,
  ): PortfolioSignal['severity'] {
    switch (severity) {
      case InsightSeverity.CRITICAL:
        return 'critical';
      case InsightSeverity.HIGH:
        return 'high';
      case InsightSeverity.MEDIUM:
        return 'medium';
      default:
        return 'low';
    }
  }

  // ==========================================================================
  // FARM OVERVIEW
  // ==========================================================================

  /** Caller must be protected by FarmAccessGuard. */
  async getFarmOverview(member: FarmMember): Promise<FarmOverview> {
    const farmId = member.farmId;
    const farm = await this.farmFor(member);

    const [houses, flocks] = await Promise.all([
      this.poultryHousesService.getHousesForFarms([farmId]),

      this.flockService.getFlocksForFarms([farmId]),
    ]);

    const farmFlocks = this.getFlocksForFarm(flocks, farmId);

    // Closed flocks count in the structural breakdown but are never evaluated,
    // exactly as in the summary.
    const performance = await this.flockPerformanceService.evaluateFarm(
      farmId,
      farmFlocks.filter((flock) => flock.status !== FlockStatus.CLOSED),
    );

    const breakdown = this.buildFarmBreakdown(
      farm,
      houses,
      flocks,
      performance,
    );

    const lane = this.summarizeInsightLane(
      performance,
      farmFlocks.filter((flock) => flock.status !== FlockStatus.CLOSED).length,
    );
    const byUrgency = (a: PortfolioAttentionItem, b: PortfolioAttentionItem) =>
      this.compareAttention(a, b);

    const attention = [...lane.attention].sort(byUrgency);
    const insights = [...lane.insights].sort(byUrgency);

    const actionsByFlock = new Map<string, PortfolioAttentionItem[]>();
    for (const item of lane.attention) {
      const list = actionsByFlock.get(item.flockId) ?? [];
      list.push(item);
      actionsByFlock.set(item.flockId, list);
    }

    const flockPerformance = performance.flocksPerformance
      .map((flock) => {
        const actions = actionsByFlock.get(flock.flockId) ?? [];
        const highest = actions.reduce<InsightSeverity | null>(
          (top, item) =>
            top === null || SEVERITY_RANK[item.severity] > SEVERITY_RANK[top]
              ? item.severity
              : top,
          null,
        );

        return {
          flockId: flock.flockId,
          flockName: flock.flockName,
          currentCount: flock.currentBirds,
          insightCount: flock.allConcerns.length,
          actionableInsightCount: actions.length,
          highestSeverity: highest,
          performanceScore: flock.performanceScore,
        };
      })
      .sort((a, b) => a.performanceScore - b.performanceScore);

    const criticalRisk = lane.critical > 0;
    const needsAttention = lane.attention.length > 0;

    return {
      ...breakdown,

      attention: attention.slice(0, 20),

      insights: insights.slice(0, 50),

      flockPerformance,

      questions: {
        performingWell: !criticalRisk && !needsAttention && !lane.hasDataGap,

        needsAttention,

        criticalRisk,
      },

      generatedAt: new Date(),
    };
  }

  // ==========================================================================
  // FARM ATTENTION
  // ==========================================================================

  /** Caller must be protected by FarmAccessGuard: no access check happens here. */
  async getFarmAttention(farmId: string): Promise<PortfolioAttentionItem[]> {
    const performance = await this.flockPerformanceService.evaluateFarm(farmId);

    return this.performanceToAttention(performance)
      .sort((a, b) => this.compareAttention(a, b))
      .slice(0, 50);
  }

  // ==========================================================================
  // FARM BREAKDOWN
  // ==========================================================================

  private buildFarmBreakdown(
    farm: Farm,
    houses: PoultryHouse[],
    flocks: Flock[],
    performance?: FarmFlockPerformance,
  ): PortfolioFarmBreakdown {
    const farmHouses = houses.filter((house) => house.farmId === farm.id);

    /**
     * IMPORTANT:
     *
     * Flock does not have farmId.
     *
     * Relationship:
     *
     * Farm
     *   ↓
     * PoultryHouse
     *   ↓
     * Flock
     */
    const farmFlocks = this.getFlocksForFarm(flocks, farm.id);

    const activeFlocks = farmFlocks.filter(
      (flock) => flock.status === FlockStatus.ACTIVE,
    );

    const suspendedFlocks = farmFlocks.filter(
      (flock) => flock.status === FlockStatus.SUSPENDED,
    );

    const closedFlocks = farmFlocks.filter(
      (flock) => flock.status === FlockStatus.CLOSED,
    );

    /**
     * If performance evaluation is unavailable,
     * preserve structural information.
     *
     * Performance score remains null.
     */
    const performanceData =
      performance ?? this.emptyFarmPerformance(farm.id, farmFlocks);

    const lane = this.summarizeInsightLane(
      performanceData,
      activeFlocks.length + suspendedFlocks.length,
    );

    return {
      farmId: farm.id,

      farmName: farm.name ?? 'Unnamed Farm',

      houses: {
        total: farmHouses.length,

        available: farmHouses.filter(
          (house) => house.status === HouseStatus.AVAILABLE,
        ).length,

        occupied: farmHouses.filter(
          (house) => house.status === HouseStatus.OCCUPIED,
        ).length,

        maintenance: farmHouses.filter(
          (house) => house.status === HouseStatus.MAINTENANCE,
        ).length,

        decommissioned: farmHouses.filter(
          (house) => house.status === HouseStatus.DECOMMISSIONED,
        ).length,

        resting: farmHouses.filter(
          (house) =>
            house.status === HouseStatus.AVAILABLE &&
            house.isRestComplete === false,
        ).length,
      },

      flocks: {
        total: farmFlocks.length,

        active: activeFlocks.length,

        suspended: suspendedFlocks.length,

        closed: closedFlocks.length,
      },

      birds: {
        /**
         * Structural population remains authoritative here.
         *
         * Closed flocks are excluded.
         */
        current: this.sumOperationalBirds(farmFlocks),

        active: this.sumBirds(activeFlocks),
      },

      intelligence: {
        health: lane.health,

        insightCount: lane.insights.length,

        actionableInsightCount: lane.attention.length,

        criticalInsightCount: lane.critical,

        highInsightCount: lane.high,
      },

      performanceScore: performanceData.performance.score,
    };
  }

  // ==========================================================================
  // PERFORMANCE → ATTENTION / INSIGHTS
  // ==========================================================================

  /**
   * Insight-lane view of one farm, built on the shared classifier.
   *
   * Scope: insight-engine findings only. Health, stock and finance signals live
   * in the summary (GET /dashboard/summary?farmId=), which is the single source
   * of a farm's overall state.
   */
  private summarizeInsightLane(
    performance: FarmFlockPerformance,
    openFlockCount: number,
  ) {
    const attention = this.performanceToAttention(performance);
    const insights = this.performanceToInsights(performance);

    const critical = attention.filter(
      (item) => item.severity === InsightSeverity.CRITICAL,
    ).length;
    const high = attention.filter(
      (item) => item.severity === InsightSeverity.HIGH,
    ).length;

    const health: PortfolioHealth =
      critical > 0
        ? 'critical'
        : attention.length > 0
          ? 'attention'
          : 'healthy';

    const assessable = performance.flocksPerformance.filter(
      (flock) => flock.assessable,
    ).length;

    // "Healthy" must never rest on "nothing detected" alone.
    const hasDataGap =
      assessable < openFlockCount ||
      insights.some(
        (item) =>
          item.lane === 'data_gap' && item.severity !== InsightSeverity.LOW,
      );

    return { attention, insights, critical, high, health, hasDataGap };
  }

  /**
   * Distinct ACTION items: same lane rule and same one-per-flock-and-topic
   * de-duplication as the summary, so counts match everywhere. Highest severity
   * wins when two concerns share a topic.
   */
  private performanceToAttention(
    performance: FarmFlockPerformance,
  ): PortfolioAttentionItem[] {
    const byKey = new Map<string, PortfolioAttentionItem>();

    for (const flock of performance.flocksPerformance) {
      for (const concern of flock.allConcerns) {
        if (this.classifyConcern(concern) !== 'action') continue;

        const key = `${flock.flockId}:${this.insightTopic(concern)}`;
        const item = this.toAttentionItem(flock, concern);
        const existing = byKey.get(key);

        if (
          !existing ||
          SEVERITY_RANK[item.severity] > SEVERITY_RANK[existing.severity]
        ) {
          byKey.set(key, item);
        }
      }
    }

    return [...byKey.values()];
  }

  /**
   * Insights for the farm command center, built from `allConcerns` so
   * informational (non-actionable) findings are visible, not only the
   * actionable subset that `attention` carries.
   */
  private performanceToInsights(
    performance: FarmFlockPerformance,
  ): PortfolioAttentionItem[] {
    return performance.flocksPerformance.flatMap((flock) =>
      flock.allConcerns.map((concern) => this.toAttentionItem(flock, concern)),
    );
  }

  private toAttentionItem(
    flock: FlockPerformance,
    concern: PerformanceConcern,
  ): PortfolioAttentionItem {
    /**
     * PerformanceConcern.timestamp is the insight's own timestamp
     * (carried through from Insight.timestamp). Fall back to the
     * flock's evaluation time if for any reason it is missing.
     */
    const timestamp =
      concern.timestamp instanceof Date
        ? concern.timestamp
        : flock.evaluatedAt instanceof Date
          ? flock.evaluatedAt
          : new Date(flock.evaluatedAt);

    return {
      flockId: flock.flockId,

      flockName: flock.flockName,

      lane: this.classifyConcern(concern),

      category: concern.category,

      severity: concern.severity,

      title: concern.title,

      description: concern.description,

      isActionable: concern.isActionable,

      /**
       * @deprecated — v2 has no numeric confidence. Kept for API
       * compatibility only; always null.
       */
      confidence: null,

      /**
       * v2 replacement for `confidence`. A tier, not a number.
       */
      evidenceStrength: concern.evidenceStrength,

      timestamp,
    };
  }

  // ==========================================================================
  // FARM PERFORMANCE HEALTH
  // ==========================================================================

  // ==========================================================================
  // FLOCK → FARM
  // ==========================================================================

  /**
   * Flock does not contain farmId.
   *
   * Correct relationship:
   *
   * Farm
   *   ↓
   * PoultryHouse
   *   ↓
   * Flock
   */
  private getFlocksForFarm(flocks: Flock[], farmId: string): Flock[] {
    return flocks.filter((flock) => flock.house?.farmId === farmId);
  }

  // ==========================================================================
  // FLOCK SEVERITY
  // ==========================================================================

  // ==========================================================================
  // FARM ACCESS
  // ==========================================================================

  /**
   * Membership-based, like every other farm-scoped module: FarmsService.findOne
   * verifies an active FarmMember row (owner, manager or worker) and throws
   * NotFound / Forbidden itself. Farm.ownerId is not the rule.
   */
  /**
   * The farm entity for a verified member. Uses the relation when the guard's
   * lookup already loaded it, otherwise one findOne.
   */
  private async farmFor(member: FarmMember): Promise<Farm> {
    const loaded = (member as FarmMember & { farm?: Farm }).farm;
    return loaded ?? this.farmsService.findOne(member.farmId, member.userId);
  }

  // ==========================================================================
  // STRUCTURAL FALLBACK
  // ==========================================================================

  /**
   * Creates structural information only.
   *
   * It NEVER invents a performance score.
   */
  private emptyFarmPerformance(
    farmId: string,
    farmFlocks: Flock[],
  ): FarmFlockPerformance {
    const activeFlocks = farmFlocks.filter(
      (flock) => flock.status === FlockStatus.ACTIVE,
    );

    const suspendedFlocks = farmFlocks.filter(
      (flock) => flock.status === FlockStatus.SUSPENDED,
    );

    const closedFlocks = farmFlocks.filter(
      (flock) => flock.status === FlockStatus.CLOSED,
    );

    const operationalFlocks = [...activeFlocks, ...suspendedFlocks];

    return {
      farmId,

      flocks: {
        total: farmFlocks.length,

        active: activeFlocks.length,

        suspended: suspendedFlocks.length,

        closed: closedFlocks.length,
      },

      birds: {
        total: this.sumBirds(operationalFlocks),

        active: this.sumBirds(activeFlocks),

        atRisk: 0,
      },

      performance: {
        score: null,

        evaluatedFlocks: 0,

        healthyFlocks: 0,

        attentionFlocks: 0,

        criticalFlocks: 0,
      },

      insights: {
        total: 0,

        actionable: 0,

        critical: 0,

        high: 0,
      },

      flocksPerformance: [],

      evaluatedAt: new Date(),
    };
  }

  // ==========================================================================
  // HELPERS
  // ==========================================================================

  private compareAttention(
    a: PortfolioAttentionItem,
    b: PortfolioAttentionItem,
  ): number {
    const severityDifference =
      SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];

    if (severityDifference !== 0) {
      return severityDifference;
    }

    return this.performanceTimestamp(b) - this.performanceTimestamp(a);
  }

  private performanceTimestamp(item: PortfolioAttentionItem): number {
    const timestamp =
      item.timestamp instanceof Date
        ? item.timestamp.getTime()
        : new Date(item.timestamp).getTime();

    return Number.isFinite(timestamp) ? timestamp : 0;
  }

  private sumBirds(flocks: Flock[]): number {
    return flocks.reduce(
      (sum, flock) => sum + this.safeNumber(flock.currentCount),
      0,
    );
  }

  private sumOperationalBirds(flocks: Flock[]): number {
    return this.sumBirds(
      flocks.filter((flock) => flock.status !== FlockStatus.CLOSED),
    );
  }

  private safeNumber(value: number | string | null | undefined): number {
    const parsed = Number(value ?? 0);

    return Number.isFinite(parsed) ? parsed : 0;
  }

  /** Least privilege by default: an unrecognised membership role is never an owner. */
  private toHealthRole(role: FarmMemberRole): HealthActor['role'] {
    switch (role) {
      case FarmMemberRole.OWNER:
        return 'owner';
      case FarmMemberRole.MANAGER:
        return 'manager';
      default:
        return 'worker';
    }
  }

  private settledValue<T>(
    result: PromiseSettledResult<T>,
    unavailable: UnavailableSection[],
    source: UnavailableSection,
  ): T | null {
    if (result.status === 'fulfilled') return result.value;

    if (!unavailable.includes(source)) unavailable.push(source);
    this.logger.error(
      `Portfolio source "${source}" failed`,
      result.reason instanceof Error
        ? result.reason.stack
        : String(result.reason),
    );

    return null;
  }

  // ==========================================================================
  // SIGNAL BUILDERS
  // ==========================================================================

  /**
   * THE rule that sorts an insight concern into a lane. Every consumer
   * (summary, flock breakdown, farm overview, attention) uses it, so a concern
   * can never be an action on one screen and a data gap on another.
   *
   *   data_gap  the concern is about missing or poor-quality data
   *   action    a real finding at or above MIN_ACTION_RANK
   *   info      a real finding below that (visible, never an action)
   */
  private classifyConcern(
    concern: PerformanceConcern,
  ): 'action' | 'data_gap' | 'info' {
    if (concern.kind === 'data' || concern.kind === 'quality') {
      return 'data_gap';
    }

    return SEVERITY_RANK[concern.severity] >= MIN_ACTION_RANK
      ? 'action'
      : 'info';
  }

  /** needs_action signals from insight concerns classified as actions. */
  private buildInsightActionSignals(
    farm: Farm,
    flocksPerformance: FlockPerformance[],
  ): PortfolioSignal[] {
    const signals: PortfolioSignal[] = [];

    for (const flock of flocksPerformance) {
      for (const concern of flock.allConcerns) {
        if (this.classifyConcern(concern) === 'action') {
          signals.push(this.insightToSignal(farm, flock, concern, 'threshold'));
        }
      }
    }

    return signals;
  }

  private insightToSignal(
    farm: Farm,
    flock: FlockPerformance,
    concern: PerformanceConcern,
    reason: PortfolioReason,
  ): PortfolioSignal {
    const lane =
      concern.kind === 'data' || concern.kind === 'quality'
        ? 'data_gap'
        : 'needs_action';
    const timestamp = this.toIsoString(concern.timestamp, flock.evaluatedAt);

    return {
      key: `${farm.id}:${flock.flockId || '-'}:-:${this.insightTopic(concern)}`,
      lane,
      source: 'insight',
      sources: ['insight'],
      farmId: farm.id,
      farmName: farm.name ?? 'Unnamed Farm',
      flockId: flock.flockId,
      flockName: flock.flockName,
      severity: this.toSignalSeverity(concern.severity),
      reason,
      title: concern.title,
      description: concern.description,
      detectedAt: timestamp,
      dataThrough: timestamp,
      deepLink: { farmId: farm.id, flockId: flock.flockId },
    };
  }

  /** Topic for cross-source dedupe. Never defaults to an unrelated topic. */
  private insightTopic(concern: PerformanceConcern): string {
    if (concern.kind === 'quality') return 'data_quality';

    const category = String(concern.category);

    switch (category) {
      case 'mortality':
        return 'mortality';
      case 'health':
        return 'health';
      case 'production':
        return 'egg_production';
      case 'feed':
        return 'feed_intake';
      case 'growth':
        return 'growth';
      default:
        return `insight_${category}`;
    }
  }

  /**
   * Topic for health alerts and incidents, from their own text. Falls back to
   * the generic `health` topic, never to `mortality`.
   */
  private healthTopic(...parts: Array<string | null | undefined>): string {
    const text = parts.filter(Boolean).join(' ').toLowerCase();

    if (/mortalit|death|dying|culling/.test(text)) return 'mortality';
    if (/\begg|laying|production/.test(text)) return 'egg_production';
    if (/feed/.test(text)) return 'feed_intake';
    if (/growth|weight/.test(text)) return 'growth';

    return 'health';
  }

  /**
   * Health's own "no records logged" alert. It duplicates the records signal,
   * so it is kept only as a corroborating source. Both the rule key and the
   * title are normalised to plain words and matched against anchored patterns,
   * so a real alert such as "no records of mortality" is never swallowed.
   */
  private isRecordsGapAlert(alert: {
    ruleKey?: unknown;
    title?: string;
  }): boolean {
    return [alert.ruleKey, alert.title].some((value) => {
      const text = String(value ?? '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();

      return RECORDS_GAP_PATTERNS.some((pattern) => pattern.test(text));
    });
  }

  /** Higher wins when several sources report the same problem. */
  private precedence(signal: PortfolioSignal): number {
    if (signal.source === 'health') {
      // confirmed/open incident and verification concerns > live alert
      return signal.reason === 'threshold' ? 5 : 6;
    }
    if (signal.source === 'insight') return 3;
    if (signal.source === 'records') return 1;

    return 4;
  }

  /**
   * One signal per problem. Winner by precedence (incident > health alert >
   * insight > data gap); the merged signal keeps the highest severity seen and
   * lists every source that agreed.
   */
  private dedupeSignals(signals: PortfolioSignal[]): PortfolioSignal[] {
    const byKey = new Map<string, PortfolioSignal>();

    for (const signal of signals) {
      const current = byKey.get(signal.key);

      if (!current) {
        byKey.set(signal.key, { ...signal, sources: [...signal.sources] });
        continue;
      }

      const winner =
        this.precedence(signal) > this.precedence(current) ? signal : current;
      const severity =
        SEVERITY_ORDER[signal.severity] < SEVERITY_ORDER[current.severity]
          ? signal.severity
          : current.severity;

      byKey.set(signal.key, {
        ...winner,
        severity,
        sources: [...new Set([...current.sources, ...signal.sources])],
      });
    }

    return [...byKey.values()];
  }

  /**
   * Critical first, then withdrawals needing verification, then severity, then
   * source (health events, money, stock, insights), then newest. Equal
   * severities used to tie on "detected now", which is arbitrary for stock and
   * finance signals.
   */
  private orderNeedsAction(signals: PortfolioSignal[]): PortfolioSignal[] {
    const group = (signal: PortfolioSignal) =>
      signal.severity === 'critical'
        ? 0
        : signal.reason === 'verification_needed'
          ? 1
          : 2;

    return [...signals].sort(
      (a, b) =>
        group(a) - group(b) ||
        SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
        SOURCE_PRIORITY[a.source] - SOURCE_PRIORITY[b.source] ||
        Date.parse(b.detectedAt) - Date.parse(a.detectedAt),
    );
  }

  /** Severity first, then longest without a record (never logged first). */
  private orderDataGaps(signals: PortfolioSignal[]): PortfolioSignal[] {
    return [...signals].sort(
      (a, b) =>
        SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
        (a.dataThrough ?? '').localeCompare(b.dataThrough ?? '') ||
        a.farmName.localeCompare(b.farmName),
    );
  }

  // ==========================================================================
  // SOURCE LOADERS (isolated per farm; they throw only if EVERY farm failed)
  // ==========================================================================

  private async loadHealth(
    memberships: Array<{ farm: Farm; role: FarmMemberRole }>,
    userId: string,
    today: string,
    date: string,
  ): Promise<HealthLoadResult> {
    const byFarm = new Map<
      string,
      {
        signals: PortfolioSignal[];
        activeWithdrawalCount: number;
        recordsGapFlockIds: Set<string>;
      }
    >();
    const failedFarmIds = new Set<string>();
    const truncatedFarmIds = new Set<string>();

    await mapWithConcurrency(
      memberships,
      SOURCE_CONCURRENCY,
      async ({ farm, role }) => {
        const recordsGapFlockIds = new Set<string>();

        // The user's real id and their real role ON THIS FARM.
        const actor: HealthActor = {
          id: userId,
          role: this.toHealthRole(role),
          name: 'Portfolio',
        };

        const [alertsResult, incidentsResult, withdrawalsResult] =
          await Promise.allSettled([
            this.healthAlertsService.list(farm.id, actor, {
              includeShadow: false,
              limit: HEALTH_PAGE_LIMIT,
            }),
            this.healthIncidentsService.list(farm.id, {
              statuses: [
                IncidentStatus.SUSPECTED,
                IncidentStatus.INVESTIGATING,
                IncidentStatus.CONFIRMED,
                IncidentStatus.TREATING,
                IncidentStatus.RECOVERING,
              ],
              limit: HEALTH_PAGE_LIMIT,
            }),
            this.treatmentsService.getActiveWithdrawals(farm.id, date),
          ]);

        const signals: PortfolioSignal[] = [];
        let failed = false;
        const logFailure = (what: string, reason: unknown) => {
          failed = true;
          this.logger.error(
            `Portfolio health ${what} failed for farm ${farm.id}`,
            reason instanceof Error ? reason.stack : String(reason),
          );
        };

        if (incidentsResult.status === 'fulfilled') {
          if (this.isTruncated(incidentsResult.value)) {
            truncatedFarmIds.add(farm.id);
          }

          for (const incident of incidentsResult.value.data ?? []) {
            const flocks = incident.flocks ?? [];
            const rawSeverity = String(incident.severity);
            const baseSeverity: PortfolioSignal['severity'] =
              rawSeverity === 'critical'
                ? 'critical'
                : rawSeverity === 'high'
                  ? 'high'
                  : rawSeverity === 'moderate'
                    ? 'medium'
                    : 'low';

            const topic = this.healthTopic(
              this.field<string>(incident, 'category'),
              this.field<string>(incident, 'type'),
              incident.title,
            );
            const status = (this.field<string>(incident, 'status') ?? 'open')
              .toLowerCase()
              .replace(/_/g, ' ');
            const openedOn = new Date(incident.createdAt)
              .toISOString()
              .slice(0, 10);
            const daysOpen = Math.max(0, daysBetween(openedOn, today));
            // An incident nobody has resolved for a week stops being routine.
            const { severity, escalated } = this.escalateIncidentSeverity(
              baseSeverity,
              daysOpen,
            );
            const openFor =
              daysOpen === 0
                ? 'opened today'
                : `open for ${daysOpen} day${daysOpen === 1 ? '' : 's'}`;

            const targets: Array<{ id: string | null; name: string | null }> =
              flocks.length
                ? flocks.map((flock) => ({ id: flock.id, name: flock.name }))
                : [{ id: null, name: null }];

            for (const target of targets) {
              signals.push({
                key: `${farm.id}:${target.id ?? '-'}:-:${topic}`,
                lane: 'needs_action',
                source: 'health',
                sources: ['health'],
                farmId: farm.id,
                farmName: farm.name ?? 'Unnamed Farm',
                flockId: target.id,
                flockName: target.name,
                severity,
                reason: 'real_event',
                title: incident.title,
                description: `Health incident (${status}), ${openFor}${
                  target.name ? ` on ${target.name}` : ''
                }.${escalated ? ' Escalated after a week unresolved.' : ''}`,
                detectedAt: new Date(incident.createdAt).toISOString(),
                dataThrough: date,
                deepLink: { farmId: farm.id, flockId: target.id },
              });
            }
          }
        } else {
          logFailure('incidents', incidentsResult.reason);
        }

        if (alertsResult.status === 'fulfilled') {
          if (this.isTruncated(alertsResult.value)) {
            truncatedFarmIds.add(farm.id);
          }

          for (const alert of alertsResult.value.data ?? []) {
            // Shadow alerts exist to validate rules; never farmer-facing.
            if (alert.isShadow) continue;

            // Health's own "no records logged" alert is a data gap, not an
            // action, and duplicates the records signal built from records and
            // insights. Keep it only as a corroborating source.
            if (this.isRecordsGapAlert(alert)) {
              if (alert.flockId) recordsGapFlockIds.add(alert.flockId);
              continue;
            }

            const severity: PortfolioSignal['severity'] =
              alert.severity === 'urgent'
                ? 'critical'
                : alert.severity === 'warning'
                  ? 'high'
                  : 'low';

            // Same rule as insights: below MEDIUM is informational, not an
            // action, and must not turn a farm "attention".
            if (severity === 'low') continue;

            const topic = this.healthTopic(String(alert.ruleKey), alert.title);

            signals.push({
              key: `${farm.id}:${alert.flockId ?? '-'}:-:${topic}`,
              lane: 'needs_action',
              source: 'health',
              sources: ['health'],
              farmId: farm.id,
              farmName: farm.name ?? 'Unnamed Farm',
              flockId: alert.flockId ?? null,
              flockName: alert.flock?.name ?? null,
              severity,
              reason: 'threshold',
              title: alert.title,
              description: alert.summary,
              detectedAt: new Date(alert.createdAt).toISOString(),
              dataThrough: alert.lastSeenOn,
              deepLink: { farmId: farm.id, flockId: alert.flockId ?? null },
            });
          }
        } else {
          logFailure('alerts', alertsResult.reason);
        }

        let activeWithdrawalCount = 0;

        if (withdrawalsResult.status === 'fulfilled') {
          activeWithdrawalCount = withdrawalsResult.value.length;

          for (const withdrawal of withdrawalsResult.value) {
            // Unknown withdrawal is a verification concern, never a violation.
            if (!withdrawal.hasUnknownWithdrawal) continue;

            signals.push({
              key: `${farm.id}:${withdrawal.flockId}:-:withdrawal`,
              lane: 'needs_action',
              source: 'health',
              sources: ['health'],
              farmId: farm.id,
              farmName: farm.name ?? 'Unnamed Farm',
              flockId: withdrawal.flockId,
              flockName: withdrawal.flockName,
              severity: 'high',
              reason: 'verification_needed',
              title: 'Withdrawal status needs verification',
              description:
                'A treatment has no confirmed withdrawal period. Verify it before selling eggs or meat from this flock.',
              detectedAt: new Date().toISOString(),
              dataThrough: date,
              deepLink: { farmId: farm.id, flockId: withdrawal.flockId },
            });
          }
        } else {
          logFailure('withdrawals', withdrawalsResult.reason);
        }

        if (failed) failedFarmIds.add(farm.id);
        byFarm.set(farm.id, {
          signals,
          activeWithdrawalCount,
          recordsGapFlockIds,
        });
      },
    );

    if (memberships.length > 0 && failedFarmIds.size === memberships.length) {
      throw new Error('Health data failed for every farm');
    }

    return { byFarm, failedFarmIds, truncatedFarmIds };
  }

  /**
   * Finance follows the selected period only when one was requested. Callers
   * that send no range/from/to get the previous behaviour, unchanged.
   */
  private resolveFinanceWindows(
    query: RawPeriodQuery | undefined,
    today: string,
  ): {
    period: { from: string; to: string };
    comparison: { from: string; to: string };
  } | null {
    if (
      !query ||
      (query.range === undefined &&
        query.from === undefined &&
        query.to === undefined)
    ) {
      return null;
    }

    try {
      const resolved = resolvePeriod(query, today);
      return { period: resolved.period, comparison: resolved.comparison };
    } catch (error) {
      if (error instanceof InvalidPeriodError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  private escalateIncidentSeverity(
    severity: PortfolioSignal['severity'],
    daysOpen: number,
  ): { severity: PortfolioSignal['severity']; escalated: boolean } {
    if (daysOpen < INCIDENT_ESCALATE_AFTER_DAYS) {
      return { severity, escalated: false };
    }
    if (severity === 'low') return { severity: 'medium', escalated: true };
    if (severity === 'medium') return { severity: 'high', escalated: true };
    return { severity, escalated: false };
  }

  private async loadPortfolioFinance(
    memberships: Array<{ farm: Farm; role: FarmMemberRole }>,
    windows: {
      period: { from: string; to: string };
      comparison: { from: string; to: string };
    } | null = null,
  ): Promise<PortfolioFinanceResult> {
    const eligible = memberships.filter(
      ({ role }) =>
        role === FarmMemberRole.OWNER || role === FarmMemberRole.MANAGER,
    );

    if (!eligible.length) {
      return {
        period: { from: '', to: '' },
        revenue: 0,
        costs: 0,
        operatingProfit: null,
        profitReason: null,
        receivablesOutstanding: 0,
        overdueReceivables: 0,
        overdueBuyerCount: 0,
        oldestOverdueDays: null,
        topDebtors: [],
        farmsIncluded: 0,
        partial: false,
        failedFarmIds: new Set(),
        truncatedFarmIds: new Set(),
        costsQuality: {
          coverage: null,
          status: 'unavailable',
          reason: 'Finance access is not available for these farms',
        },
        signalsByFarm: new Map(),
        operatingProfitByFarm: new Map(),
        previousRevenue: 0,
        previousCosts: 0,
        previousOperatingProfit: null,
        previousPartial: false,
        previousPeriod: null,
        periodMode: 'month_to_date',
        change: {
          revenuePct: null,
          costsPct: null,
          operatingProfitChange: null,
        },
      };
    }

    // Summary and receivables are independent, so they share one batch.
    // compare=true so each summary carries its previous-period figures.
    const results = await mapWithConcurrency(
      eligible,
      SOURCE_CONCURRENCY,
      async ({ farm }) => {
        const [summary, aging] = await Promise.allSettled([
          this.financeReportsService.getSummary(
            farm.id,
            windows?.period.from,
            windows?.period.to,
            true,
            windows?.comparison,
          ),
          this.financeReportsService.getReceivables(farm.id, RECEIVABLES_LIMIT),
        ]);

        return { farm, summary, aging };
      },
    );

    const failedFarmIds = new Set<string>();
    const truncatedFarmIds = new Set<string>();
    const logFailure = (what: string, farmId: string, reason: unknown) => {
      failedFarmIds.add(farmId);
      this.logger.error(
        `Portfolio finance ${what} failed for farm ${farmId}`,
        reason instanceof Error ? reason.stack : String(reason),
      );
    };

    const succeeded: Array<{ farm: Farm; summary: FinanceSummary }> = [];

    for (const { farm, summary, aging } of results) {
      if (summary.status === 'fulfilled') {
        succeeded.push({ farm, summary: summary.value });
      } else {
        logFailure('summary', farm.id, summary.reason);
      }
      if (aging.status === 'rejected') {
        logFailure('receivables', farm.id, aging.reason);
      }
    }

    if (!succeeded.length) {
      throw new Error('Finance summary failed for every eligible farm');
    }

    let revenue = 0;
    let costs = 0;
    let receivablesOutstanding = 0;
    let overdueReceivables = 0;
    let oldestOverdueDays: number | null = null;
    let previousRevenue = 0;
    let previousCosts = 0;
    let previousPartial = false;
    const debtorMap = new Map<string, { amount: number; oldest: number }>();
    const operatingProfitByFarm = new Map<string, number | null>();
    const signalsByFarm = new Map<string, PortfolioSignal[]>();

    for (const { farm, summary } of succeeded) {
      revenue += summary.revenue.total;
      costs += summary.costs.total;
      receivablesOutstanding += summary.receivablesOutstanding;

      // No recorded costs means profit is unknown, not "equal to revenue".
      operatingProfitByFarm.set(
        farm.id,
        summary.costs.total === 0 ? null : summary.operatingProfit,
      );

      // Previous period: skip silently if the summary didn't include it.
      // Marking previousPartial=true means the whole comparison becomes null
      // downstream — never an optimistic sum over only the farms that
      // happened to have previous data.
      const prev = summary.previous;
      if (!prev) {
        previousPartial = true;
      } else {
        previousRevenue += prev.revenue.total;
        previousCosts += prev.costs.total;
      }

      const agingResult = results.find(
        (entry) => entry.farm.id === farm.id,
      )?.aging;
      if (agingResult?.status !== 'fulfilled') continue;

      const report = agingResult.value;
      if (report.items.length >= RECEIVABLES_LIMIT) {
        // Overdue totals for this farm may be incomplete.
        truncatedFarmIds.add(farm.id);
      }
      const overdueItems = report.items.filter((item) => item.daysOverdue > 0);
      const farmOverdue = overdueItems.reduce(
        (sum, item) => sum + item.outstanding,
        0,
      );
      overdueReceivables += farmOverdue;

      for (const item of overdueItems) {
        const buyerName = item.counterparty ?? 'Unspecified buyer';
        const current = debtorMap.get(buyerName) ?? { amount: 0, oldest: 0 };
        debtorMap.set(buyerName, {
          amount: current.amount + item.outstanding,
          oldest: Math.max(current.oldest, item.daysOverdue),
        });
        oldestOverdueDays = Math.max(oldestOverdueDays ?? 0, item.daysOverdue);
      }

      const farmSignals: PortfolioSignal[] = [];
      const oldestItemDays = overdueItems.reduce(
        (oldest, item) => Math.max(oldest, item.daysOverdue),
        0,
      );

      if (oldestItemDays > 0) {
        farmSignals.push({
          key: `${farm.id}:-:-:receivables`,
          lane: 'needs_action',
          source: 'finance',
          sources: ['finance'],
          farmId: farm.id,
          farmName: farm.name ?? 'Unnamed Farm',
          flockId: null,
          flockName: null,
          severity: oldestItemDays > OVERDUE_HIGH_DAYS ? 'high' : 'medium',
          reason: 'financial_exposure',
          title: 'Overdue customer receipts need attention',
          description: `KES ${this.round(farmOverdue, 2).toLocaleString('en-US')} is overdue, the oldest for ${oldestItemDays} days.`,
          detectedAt: new Date().toISOString(),
          dataThrough: report.asOf,
          deepLink: { farmId: farm.id, flockId: null },
        });
      }

      signalsByFarm.set(farm.id, farmSignals);
    }

    // Previous-period profit follows the same honesty rule as current:
    // null when previous costs are zero (no P&L baseline), and null when
    // any eligible farm's previous period was unavailable.
    const previousOperatingProfit =
      previousPartial || previousCosts === 0
        ? null
        : this.round(previousRevenue - previousCosts, 2);

    // Current-period profit computed once — used by both operatingProfit
    // and the change calculation so they can never disagree.
    const currentOperatingProfit =
      costs === 0 ? null : this.round(revenue - costs, 2);

    const revenuePct =
      previousPartial || previousRevenue === 0
        ? null
        : this.round(((revenue - previousRevenue) / previousRevenue) * 100, 1);

    // Costs going to zero is either a genuine pause or a data gap — we
    // can't distinguish reliably, so we don't claim a percentage change.
    // (Revenue has no equivalent gap — zero revenue means zero sales.)
    const costsPct =
      previousPartial || previousCosts === 0 || costs === 0
        ? null
        : this.round(((costs - previousCosts) / previousCosts) * 100, 1);

    const operatingProfitChange =
      currentOperatingProfit === null || previousOperatingProfit === null
        ? null
        : this.round(currentOperatingProfit - previousOperatingProfit, 2);

    const topDebtors = [...debtorMap.entries()]
      .map(([buyerName, value]) => ({
        buyerName,
        amount: this.round(value.amount, 2),
        oldestOverdueDays: value.oldest,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, TOP_DEBTORS_LIMIT);

    const period = succeeded[0].summary.period;
    const costsQuality = await this.queries.loadFeedCostingCoverage(
      succeeded.map(({ farm }) => farm.id),
      period.from,
      period.to,
    );

    return {
      period,
      revenue: this.round(revenue, 2),
      costs: this.round(costs, 2),
      operatingProfit: currentOperatingProfit,
      profitReason: costs === 0 ? 'no_costs_recorded' : null,
      receivablesOutstanding: this.round(receivablesOutstanding, 2),
      overdueReceivables: this.round(overdueReceivables, 2),
      overdueBuyerCount: debtorMap.size,
      oldestOverdueDays,
      topDebtors,
      farmsIncluded: succeeded.length,
      partial: failedFarmIds.size > 0,
      failedFarmIds,
      truncatedFarmIds,
      costsQuality,
      signalsByFarm,
      operatingProfitByFarm,
      previousRevenue: this.round(previousRevenue, 2),
      previousCosts: this.round(previousCosts, 2),
      previousOperatingProfit,
      previousPartial,
      previousPeriod: windows
        ? (succeeded[0].summary.previous?.comparisonRange ?? null)
        : null,
      periodMode: windows ? 'selected' : 'month_to_date',
      change: {
        revenuePct,
        costsPct,
        operatingProfitChange,
      },
    };
  }
  private async loadInventory(
    memberships: Array<{ farm: Farm; role: FarmMemberRole }>,
  ): Promise<InventoryLoadResult> {
    const byFarm = new Map<string, PortfolioSignal[]>();
    const failedFarmIds = new Set<string>();
    const truncatedFarmIds = new Set<string>();

    await mapWithConcurrency(
      memberships,
      SOURCE_CONCURRENCY,
      async ({ farm }) => {
        try {
          const allAlerts = await this.inventoryService.getFarmAlerts(farm.id);

          // getFarmAlerts has no limit; bound our own processing and say so.
          const alerts = allAlerts.slice(0, INVENTORY_ALERT_LIMIT);
          if (allAlerts.length > INVENTORY_ALERT_LIMIT) {
            truncatedFarmIds.add(farm.id);
          }

          // Stock items are only needed to tell feed from everything else, and
          // only when a stock-level alert exists. Expired alerts need no lookup.
          const needsCategory = alerts.some(
            (alert) =>
              alert.alertType === StockAlertType.CRITICAL_STOCK ||
              alert.alertType === StockAlertType.LOW_STOCK,
          );
          const items = needsCategory
            ? await this.inventoryService.getStockItems(farm.id)
            : [];
          const feedItemIds = new Set(
            items
              .filter((item) => item.category === StockCategory.FEED)
              .map((item) => item.id),
          );

          const signals: PortfolioSignal[] = [];

          for (const alert of alerts) {
            const isFeed = feedItemIds.has(alert.itemId);
            let severity: PortfolioSignal['severity'];
            let title: string;

            if (alert.alertType === StockAlertType.EXPIRED) {
              severity = 'medium';
              title = 'Expired inventory needs review';
            } else if (alert.alertType === StockAlertType.CRITICAL_STOCK) {
              severity = isFeed ? 'critical' : 'high';
              title = isFeed
                ? 'Feed stock is critical'
                : 'Critical stock needs attention';
            } else if (alert.alertType === StockAlertType.LOW_STOCK && isFeed) {
              severity = 'high';
              title = 'Feed stock is low';
            } else {
              continue; // low non-feed stock, overstock, quality: not portfolio-level
            }

            signals.push({
              key: `${farm.id}:-:${alert.itemId}:stock`,
              lane: 'needs_action',
              source: 'inventory',
              sources: ['inventory'],
              farmId: farm.id,
              farmName: farm.name ?? 'Unnamed Farm',
              flockId: null,
              flockName: null,
              severity,
              reason: 'threshold',
              title,
              description: alert.message,
              detectedAt: new Date().toISOString(),
              dataThrough: null,
              deepLink: { farmId: farm.id, flockId: null },
            });
          }

          byFarm.set(farm.id, signals);
        } catch (error) {
          failedFarmIds.add(farm.id);
          this.logger.error(
            `Portfolio inventory failed for farm ${farm.id}`,
            error instanceof Error ? error.stack : String(error),
          );
        }
      },
    );

    if (memberships.length > 0 && failedFarmIds.size === memberships.length) {
      throw new Error('Inventory data failed for every farm');
    }

    return { byFarm, failedFarmIds, truncatedFarmIds };
  }

  private emptyPortfolioResponse(farmId: string | null): PortfolioResponse {
    return {
      generatedAt: new Date().toISOString(),
      scope: {
        kind: farmId ? 'farm' : 'portfolio',
        farmId: farmId ?? null,
        farmName: null, // no memberships means no name to look up
      },
      unavailable: [],
      needsAction: { totalCount: 0, items: [] },
      dataGaps: {
        totalCount: 0,
        flocksAffected: 0,
        items: [],
        asOfDate: addDays(todayInFarmTimezone(), -1),
      },
      money: null,
      production: null,
      farms: [],
      notes: [],
    };
  }

  // ═══════════════════════════════════════════════════════════════════════
  // PRODUCTION
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * Fleet-wide egg production and mortality for egg-capable flocks over the
   * last PRODUCTION_WINDOW_DAYS complete days, against the window before.
   *
   * Reuses FlockAnalyticsService and FlockRecordsService for every per-flock
   * computation, so the dashboard never diverges from the flock pages.
   *
   * Rules:
   *  - Scope is ACTIVE/SUSPENDED flocks that can lay eggs. Mortality covers
   *    those same flocks, not the whole fleet.
   *  - Totals are approved records only.
   *  - changePct is LIKE-FOR-LIKE: average per reported day, summed over flocks
   *    with approved records in both windows. A flock that skipped logging, or
   *    a week still awaiting approval, therefore never shows up as a collapse.
   */
  private async loadProduction(
    memberships: Array<{ farm: Farm; role: FarmMemberRole }>,
    flocksByFarm: Map<string, Flock[]>,
    today: string,
  ): Promise<ProductionSection | null> {
    const period = {
      from: addDays(today, -PRODUCTION_WINDOW_DAYS),
      to: addDays(today, -1),
    };
    const previousPeriod = {
      from: addDays(today, -2 * PRODUCTION_WINDOW_DAYS),
      to: addDays(today, -PRODUCTION_WINDOW_DAYS - 1),
    };

    const eggFlocks: Array<{ farmId: string; flock: Flock }> = [];

    for (const { farm } of memberships) {
      for (const flock of flocksByFarm.get(farm.id) ?? []) {
        if (
          FLOCK_CAPABILITIES[flock.type]?.includes(
            FlockCapability.EGG_PRODUCTION,
          )
        ) {
          eggFlocks.push({ farmId: farm.id, flock });
        }
      }
    }

    if (eggFlocks.length === 0) return null;

    const currentDays = this.buildDateRange(period.from, period.to);
    const currentDaySet = new Set(currentDays);
    const eggFlockIds = eggFlocks.map(({ flock }) => flock.id);
    const farmIds = [...new Set(eggFlocks.map(({ farmId }) => farmId))];

    const [perFlock, currentAgg, previousAgg] = await Promise.all([
      mapWithConcurrency(
        eggFlocks,
        SOURCE_CONCURRENCY,
        async ({ farmId, flock }) => {
          const [eggTrend, currentTotals] = await Promise.all([
            // A trend that fails costs one flock its rate, not the section.
            this.flockAnalyticsService
              .getEggProductionTrend(
                flock.id,
                farmId,
                PRODUCTION_WINDOW_DAYS,
                period,
              )
              .catch((error: unknown) => {
                this.logger.warn(
                  `Egg trend unavailable for flock ${flock.id}: ${
                    error instanceof Error ? error.message : String(error)
                  }`,
                );
                return null;
              }),
            this.flockRecordsService.getEggTotalsForFlocks(
              [flock.id],
              period.from,
              period.to,
            ),
          ]);

          return { eggTrend, currentTotals: currentTotals[0] ?? null };
        },
      ),
      this.flockRecordsService.getDailyProductionAggregates(
        farmIds,
        eggFlockIds,
        period.from,
        period.to,
      ),
      this.flockRecordsService.getDailyProductionAggregates(
        farmIds,
        eggFlockIds,
        previousPeriod.from,
        previousPeriod.to,
      ),
    ]);

    const currentWindow = this.windowTotalsByFlock(currentAgg);
    const previousWindow = this.windowTotalsByFlock(previousAgg);

    const eggsByDay = new Map<string, number>();
    const mortalityByDay = new Map<string, number>();
    const reportingByDay = new Map<string, Set<string>>();

    for (const row of currentAgg) {
      eggsByDay.set(
        row.date,
        (eggsByDay.get(row.date) ?? 0) + this.safeNumber(row.eggs),
      );
      mortalityByDay.set(
        row.date,
        (mortalityByDay.get(row.date) ?? 0) + this.safeNumber(row.mortality),
      );

      const reporters = reportingByDay.get(row.date) ?? new Set<string>();
      reporters.add(row.flockId);
      reportingByDay.set(row.date, reporters);
    }

    // Exactly one rate contribution per flock, however many daily records it has.
    const ratesByFlock: number[] = [];
    let awaitingEggsTotal = 0;
    let flocksWithPendingApproval = 0;

    for (const { eggTrend, currentTotals } of perFlock) {
      if (currentTotals) {
        const awaiting = this.safeNumber(currentTotals.awaitingEggs);
        awaitingEggsTotal += awaiting;
        if (awaiting > 0) flocksWithPendingApproval += 1;
      }

      if (!eggTrend?.available || !Array.isArray(eggTrend.daily)) continue;

      const validDailyRates = eggTrend.daily
        .filter(
          (day) =>
            currentDaySet.has(day.recordDate) &&
            typeof day.productionRatePercent === 'number' &&
            Number.isFinite(day.productionRatePercent),
        )
        .map((day) => day.productionRatePercent as number);

      if (validDailyRates.length === 0) continue;

      const flockAverageRate =
        validDailyRates.reduce((sum, rate) => sum + rate, 0) /
        validDailyRates.length;

      if (Number.isFinite(flockAverageRate))
        ratesByFlock.push(flockAverageRate);
    }

    const sumWindow = (
      window: Map<string, WindowTotals>,
      metric: 'eggs' | 'mortality',
    ) => [...window.values()].reduce((sum, flock) => sum + flock[metric], 0);

    const currentEggsTotal = sumWindow(currentWindow, 'eggs');
    const previousEggsTotal = sumWindow(previousWindow, 'eggs');

    const placementByFlock = new Map<string, string>();
    for (const { flock } of eggFlocks) {
      placementByFlock.set(flock.id, toDayString(flock.placementDate));
    }

    const perDayEggs = currentDays.map((date) => {
      const total = eggsByDay.get(date) ?? 0;
      return {
        date,
        totalEggs: total,
        ...this.splitEggs(total),
        flocksReporting: reportingByDay.get(date)?.size ?? 0,
        flocksExpected: this.countExpectedForDate(placementByFlock, date),
      };
    });

    const perDayMortality = currentDays.map((date) => ({
      date,
      mortality: mortalityByDay.get(date) ?? 0,
      flocksReporting: reportingByDay.get(date)?.size ?? 0,
      flocksExpected: this.countExpectedForDate(placementByFlock, date),
    }));

    const avgRate =
      ratesByFlock.length > 0
        ? this.round(
            ratesByFlock.reduce((sum, rate) => sum + rate, 0) /
              ratesByFlock.length,
            1,
          )
        : null;

    return {
      period,
      previousPeriod,
      eggs: {
        current: this.buildTrayBreakdown(currentEggsTotal),
        previous: this.buildTrayBreakdown(previousEggsTotal),
        changePct: this.likeForLikeChangePct(
          currentWindow,
          previousWindow,
          'eggs',
        ),
        awaitingApproval: this.buildTrayBreakdown(awaitingEggsTotal),
        flocksWithPendingApproval,
        perDay: perDayEggs,
      },
      mortality: {
        current: sumWindow(currentWindow, 'mortality'),
        previous: sumWindow(previousWindow, 'mortality'),
        changePct: this.likeForLikeChangePct(
          currentWindow,
          previousWindow,
          'mortality',
        ),
        perDay: perDayMortality,
      },
      productionRate:
        avgRate !== null
          ? { currentAvgPercent: avgRate, flocksWithRate: ratesByFlock.length }
          : null,
      layerFlocksTotal: eggFlocks.length,
      layerFlocksReporting: currentWindow.size,
    };
  }

  // ─── helpers ────────────────────────────────────────────────────────

  /** Per-flock egg/mortality totals and reported days over one window. */
  private windowTotalsByFlock(
    rows: readonly DailyProductionRow[],
  ): Map<string, WindowTotals> {
    const byFlock = new Map<string, WindowTotals>();

    for (const row of rows) {
      const entry = byFlock.get(row.flockId) ?? {
        eggs: 0,
        mortality: 0,
        days: new Set<string>(),
      };
      entry.eggs += this.safeNumber(row.eggs);
      entry.mortality += this.safeNumber(row.mortality);
      entry.days.add(row.date);
      byFlock.set(row.flockId, entry);
    }

    return byFlock;
  }

  /**
   * Like-for-like change: for flocks with approved records in BOTH windows,
   * compare the average per reported day. Null when no flock qualifies or the
   * previous rate is zero, so missing logs never read as a collapse.
   */
  private likeForLikeChangePct(
    current: Map<string, WindowTotals>,
    previous: Map<string, WindowTotals>,
    metric: 'eggs' | 'mortality',
  ): number | null {
    let currentRate = 0;
    let previousRate = 0;
    let qualifying = 0;

    for (const [flockId, now] of current) {
      const before = previous.get(flockId);
      if (!before || now.days.size === 0 || before.days.size === 0) continue;

      currentRate += now[metric] / now.days.size;
      previousRate += before[metric] / before.days.size;
      qualifying += 1;
    }

    if (qualifying === 0 || previousRate === 0) return null;

    return this.round(((currentRate - previousRate) / previousRate) * 100, 1);
  }

  /** Every YYYY-MM-DD from `from` to `to` inclusive. */
  private buildDateRange(from: string, to: string): string[] {
    const out: string[] = [];
    let cur = from;
    while (cur <= to) {
      out.push(cur);
      cur = addDays(cur, 1);
    }
    return out;
  }

  /** Split a total egg count into trays + loose eggs + a display string. */
  private splitEggs(totalEggs: number): {
    fullTrays: number;
    looseEggs: number;
  } {
    const fullTrays = Math.floor(totalEggs / EGGS_PER_TRAY);
    const looseEggs = totalEggs % EGGS_PER_TRAY;
    return { fullTrays, looseEggs };
  }

  private buildTrayBreakdown(totalEggs: number): EggTrayBreakdown {
    const { fullTrays, looseEggs } = this.splitEggs(totalEggs);
    const display =
      totalEggs === 0
        ? '0 eggs'
        : looseEggs === 0
          ? `${totalEggs.toLocaleString('en-US')} eggs = ${fullTrays} ${
              fullTrays === 1 ? 'tray' : 'trays'
            }`
          : `${totalEggs.toLocaleString('en-US')} eggs = ${fullTrays} ${
              fullTrays === 1 ? 'tray' : 'trays'
            } + ${looseEggs} loose ${looseEggs === 1 ? 'egg' : 'eggs'}`;
    return { totalEggs, fullTrays, looseEggs, display };
  }

  private countExpectedForDate(
    placementByFlock: Map<string, string>,
    date: string,
  ): number {
    let count = 0;
    for (const placement of placementByFlock.values()) {
      if (placement <= date) count += 1;
    }
    return count;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // FLOCK BREAKDOWN
  // ═══════════════════════════════════════════════════════════════════════

  /**
   * One row per open flock for a single farm.
   *
   * Uses the SAME signal pipeline as the summary (insight actions plus Health,
   * de-duplicated the same way) and the engine's own `assessable` verdict, so a
   * flock's state can never disagree with its farm's state on the dashboard.
   */
  async getFlockBreakdown(member: FarmMember): Promise<FlockBreakdownResponse> {
    const { farmId, userId } = member;
    const farm = await this.farmFor(member);
    const membership = { farm, role: member.role };
    const scope: PortfolioScope = {
      kind: 'farm',
      farmId,
      farmName: farm.name ?? null,
    };

    const flocks = await this.flockService.getFlocksForFarms(
      [farmId],
      OPEN_FLOCK_STATUSES,
    );

    if (!flocks.length) {
      return { generatedAt: new Date().toISOString(), scope, flocks: [] };
    }

    const flockIds = flocks.map((flock) => flock.id);
    const today = todayInFarmTimezone();
    const asOfDate = addDays(today, -1);

    const [stats, lastRecordRows, performance, missingResult, healthResult] =
      await Promise.all([
        this.queries.loadFlockCumulativeStats(flockIds, farmId),
        this.flockRecordsService.getLastRecordDatesForFlocks(flockIds),
        this.flockPerformanceService.evaluateFarm(farmId, flocks),
        Promise.allSettled([
          this.flockRecordsService.getPortfolioMissingRecords(
            [farmId],
            asOfDate,
          ),
        ]).then(([result]) => result),
        Promise.allSettled([
          this.loadHealth([membership], userId, today, asOfDate),
        ]).then(([result]) => result),
      ]);

    // Health and missing-records are enrichment here: losing them degrades the
    // counts, it does not fail the page.
    const ignored: UnavailableSection[] = [];
    const missing = this.settledValue(missingResult, ignored, 'records');
    const health = this.settledValue(healthResult, ignored, 'health');

    const lastRecordByFlock = new Map<string, LastRecordInfo>(
      lastRecordRows.map((row) => [row.flockId, row] as const),
    );
    const flockNameById = new Map<string, string | null>(
      flocks.map((flock) => [flock.id, flock.name ?? null] as const),
    );
    const performanceByFlock = new Map(
      performance.flocksPerformance.map((fp) => [fp.flockId, fp] as const),
    );

    const actionSignals = this.dedupeSignals([
      ...this.buildInsightActionSignals(farm, performance.flocksPerformance),
      ...(health?.byFarm.get(farmId)?.signals ?? []),
    ]);
    const gapSignals = this.dedupeSignals(
      this.buildDataGapSignals(
        farm,
        performance.flocksPerformance,
        missing ?? [],
        lastRecordByFlock,
        today,
        asOfDate,
        flockNameById,
      ),
    );

    const groupByFlock = (signals: PortfolioSignal[]) => {
      const grouped = new Map<string, PortfolioSignal[]>();
      for (const signal of signals) {
        if (!signal.flockId) continue;
        const list = grouped.get(signal.flockId) ?? [];
        list.push(signal);
        grouped.set(signal.flockId, list);
      }
      return grouped;
    };
    const actionsByFlock = groupByFlock(actionSignals);
    const gapsByFlock = groupByFlock(gapSignals);

    const rows: FlockBreakdownRow[] = flocks.map((flock) => {
      const fp = performanceByFlock.get(flock.id);
      const flockStats = stats.get(flock.id);
      const last = lastRecordByFlock.get(flock.id);
      const actions = actionsByFlock.get(flock.id) ?? [];
      const assessable = fp?.assessable ?? false;

      let state: FlockBreakdownState;
      if (actions.some((signal) => signal.severity === 'critical')) {
        state = 'critical';
      } else if (actions.length > 0) {
        state = 'attention';
      } else if (!assessable) {
        state = 'unassessable';
      } else {
        state = 'healthy';
      }

      return {
        flockId: flock.id,
        flockName: flock.name ?? null,
        flockType: String(flock.type),
        currentCount: this.safeNumber(flock.currentCount),
        placementDate: toDayString(flock.placementDate),
        ageDays:
          Math.max(0, daysBetween(toDayString(flock.placementDate), today)) +
          this.safeNumber(flock.ageAtPlacementWeeks) * 7,
        status: String(flock.status),
        latestRecordDate: last?.lastSubmittedDate ?? null,
        latestEggs: flockStats?.latestEggs ?? null,
        latestMortality: flockStats?.latestMortality ?? null,
        recordsLogged: flockStats?.recordCount ?? 0,
        assessable,
        attentionCount: actions.length,
        dataGapCount: (gapsByFlock.get(flock.id) ?? []).length,
        state,
      };
    });

    rows.sort(
      (a, b) =>
        FLOCK_STATE_ORDER[a.state] - FLOCK_STATE_ORDER[b.state] ||
        (a.flockName ?? '').localeCompare(b.flockName ?? ''),
    );

    return { generatedAt: new Date().toISOString(), scope, flocks: rows };
  }
}