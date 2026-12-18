import { BadRequestException, Injectable } from '@nestjs/common';

import { FlockService } from '../flock/flock.service';

import { FlockRecordsService } from '../flock-records/flock-records.service';

import { FlockRecord } from '../flock-records/entities/flock-record.entity';
import { RecordStatus } from '../flock-records/enums/record-status.enum';

type ForecastConfidence = 'low' | 'moderate' | 'strong';

interface PopulationSnapshot {

  populationAtStartOfDay: number;

  mortalityBeforeDay: number;

  cullsBeforeDay: number;

}

@Injectable()

export class FlockAnalyticsService {

  constructor(

    private readonly flockService: FlockService,

    private readonly flockRecordsService: FlockRecordsService,

  ) {}

  // ==========================================================================

  // SUMMARY

  // ==========================================================================

  async getFlockSummary(flockId: string, farmId: string) {

    const flock = await this.flockService.getFlock(flockId, farmId);

    const [stats, eggStats, weightStats, recentRecords] = await Promise.all([

      this.flockRecordsService.getCumulativeStats(flockId, farmId),

      this.flockRecordsService.getEggStats(flockId, farmId),

      this.flockRecordsService.getWeightStats(flockId, farmId),

      this.flockRecordsService.getRecentApprovedRecords(flockId, farmId, 14),

    ]);

    /*

     * getRecentApprovedRecords() returns approved records, newest first.

     */

// ==========================================================================

    // AGE

    // ==========================================================================

    const placementDate = this.asDate(flock.placementDate);

    const ageInDays =

      Math.max(0, this.calendarDaysBetween(placementDate, new Date())) +

      Number(flock.ageAtPlacementWeeks ?? 0) * 7;

    // ==========================================================================

    // LATEST RECORD

    // ==========================================================================

    const today = this.toDateString(new Date());

// ==========================================================================

    // HEALTH

    // ==========================================================================

    const totalMortality = Number(stats.totalMortality ?? 0);

    const totalCulls = Number(stats.totalCulls ?? 0);

    const populationLoss = totalMortality + totalCulls;

    const initialCount = Number(flock.initialCount ?? 0);

    const currentCount = Number(flock.currentCount ?? 0);

    // ==========================================================================

    // EGG PRODUCTION

    // ==========================================================================

    const eggRecords = recentRecords
      .filter(
        (record) =>
          record.status === RecordStatus.APPROVED && record.eggCollection != null,
      )
      .sort(
        (a, b) =>
          this.asDate(b.recordDate).getTime() -
          this.asDate(a.recordDate).getTime(),
      );

    const latestEggRecord = eggRecords[0] ?? null;

    const sevenDaysAgo = this.addCalendarDays(today, -6);
    const eggRecords7d = eggRecords.filter((record) => {
      const date = this.toDateString(record.recordDate);
      return date >= sevenDaysAgo && date <= today;
    });
    const avgEggsPerDay7d = this.averageEggs(eggRecords7d);

    let latestProductionRatePercent: number | null = null;

    let productionPopulationAtStartOfDay: number | null = null;

    if (latestEggRecord) {

      productionPopulationAtStartOfDay = await this.getPopulationForDate(
        flockId,
        farmId,
        initialCount,
        currentCount,
        this.asDate(latestEggRecord.recordDate),
      );

      const eggsCollected = Number(

        latestEggRecord.eggCollection?.totalEggs ?? 0,

      );

      latestProductionRatePercent = this.calculateProductionRate(

        eggsCollected,

        productionPopulationAtStartOfDay,

      );

    }

    const totalEggs = Number(eggStats.totalEggs ?? 0);

    const totalTrays = Math.floor(totalEggs / 30);

    const looseEggs = totalEggs % 30;

    // ==========================================================================

    // FEED

    // ==========================================================================

    const latestFeedRecord = recentRecords.find(
      (record) =>
        record.status === RecordStatus.APPROVED && record.feedConsumedKg != null,
    ) ?? null;
    const latestFeedKg =
      latestFeedRecord?.feedConsumedKg != null
        ? Number(latestFeedRecord.feedConsumedKg)
        : null;

    const totalFeedKg = Number(stats.totalFeedKg ?? 0);

    /*

     * Feed consumed on a particular day should be divided by the

     * population that existed on that day, NOT necessarily today's

     * currentCount.

     */

    let feedPerBirdGramsLatest: number | null = null;

    let feedPopulationAtStartOfDay: number | null = null;

    if (latestFeedRecord && latestFeedKg !== null) {
      feedPopulationAtStartOfDay = await this.getPopulationForDate(
        flockId,
        farmId,
        initialCount,
        currentCount,
        this.asDate(latestFeedRecord.recordDate),
      );

      if (feedPopulationAtStartOfDay > 0) {

        feedPerBirdGramsLatest = this.round(

          (latestFeedKg / feedPopulationAtStartOfDay) * 1000,

          1,

        );

      }

    }

    // ==========================================================================

    // RESPONSE

    // ==========================================================================

    return {

      flock: {

        id: flock.id,

        name: flock.name,

        breed: flock.breed,

        type: flock.type,

        status: flock.status,

        stage: flock.stage,

        currentCount,

        initialCount,

        age: {

          days: ageInDays,

          weeks: this.round(ageInDays / 7, 1),

          display: `${Math.floor(ageInDays / 7)} weeks`,

        },

      },

      production: {

        latestRecordDate: latestEggRecord

          ? this.toDateString(latestEggRecord.recordDate)

          : null,

        isLatestRecordToday: latestEggRecord

          ? this.toDateString(latestEggRecord.recordDate) === today

          : false,

        latestRecordEggs: latestEggRecord

          ? Number(latestEggRecord.eggCollection?.totalEggs ?? 0)

          : null,

        latestProductionRatePercent,

        populationAtStartOfProductionDay: productionPopulationAtStartOfDay,

        avgEggsPerDay7d,

        totalEggsCollected: totalEggs,

        trayBreakdown:

          totalEggs > 0

            ? {

                fullTrays: totalTrays,

                looseEggs,

                display:

                  looseEggs === 0

                    ? `${totalEggs} eggs = ${totalTrays} ${

                        totalTrays === 1 ? 'tray' : 'trays'

                      }`

                    : `${totalEggs} eggs = ${totalTrays} ${

                        totalTrays === 1 ? 'tray' : 'trays'

                      } + ${looseEggs} loose ${

                        looseEggs === 1 ? 'egg' : 'eggs'

                      }`,

              }

            : null,

      },

      feed: {

        latestRecordDate: latestFeedRecord
          ? this.toDateString(latestFeedRecord.recordDate)
          : null,

        latestRecordFeedKg: latestFeedKg,

        totalFeedConsumedKg: totalFeedKg,

        feedPerBirdGramsLatest,

        populationAtStartOfFeedDay: feedPopulationAtStartOfDay,

      },

      health: {

        totalMortality,

        totalCulls,

        populationLoss,

        mortalityPercent: this.percentOf(totalMortality, initialCount),

        cullingPercent: this.percentOf(totalCulls, initialCount),

        survivalRatePercent: this.percentOf(

          Math.max(0, initialCount - populationLoss),

          initialCount,

        ),

      },

      growth: weightStats.latestWeighedRecord

        ? {

            available: true,

            currentAverageWeightKg: Number(

              weightStats.latestWeighedRecord.averageWeightKg,

            ),

            weightGainKg: weightStats.firstWeighedRecord

              ? this.round(

                  Number(weightStats.latestWeighedRecord.averageWeightKg) -

                    Number(weightStats.firstWeighedRecord.averageWeightKg),

                  3,

                )

              : null,

            firstWeighedOn: weightStats.firstWeighedRecord

              ? this.toDateString(weightStats.firstWeighedRecord.recordDate)

              : null,

            latestWeighedOn: this.toDateString(

              weightStats.latestWeighedRecord.recordDate,

            ),

          }

        : {

            available: false,

            reason: 'No weight records logged yet',

          },

      recordsLogged: Number(stats.recordCount ?? 0),

    };

  }

  // ==========================================================================

  // MORTALITY / CULLING

  // ==========================================================================

  async getMortalityBreakdown(flockId: string, farmId: string) {

    const flock = await this.flockService.getFlock(flockId, farmId);

    const [stats, cullingReasons] = await Promise.all([

      this.flockRecordsService.getCumulativeStats(flockId, farmId),

      this.flockRecordsService.getCullingReasonBreakdown(flockId, farmId),

    ]);

    const initialCount = Number(flock.initialCount);

    const currentCount = Number(flock.currentCount);

    const totalMortality = Number(stats.totalMortality ?? 0);

    const totalCulls = Number(stats.totalCulls ?? 0);

    return {

      initialCount,

      currentCount,

      totalMortality,

      totalCulls,

      mortalityPercent: this.percentOf(totalMortality, initialCount),

      cullingPercent: this.percentOf(totalCulls, initialCount),

      cullingReasons,

    };

  }

  // ==========================================================================

  // FEED EFFICIENCY

  // ==========================================================================

  async getFeedEfficiency(flockId: string, farmId: string) {

    const flock = await this.flockService.getFlock(flockId, farmId);

    const [stats, weightStats, eggStats] = await Promise.all([

      this.flockRecordsService.getCumulativeStats(flockId, farmId),

      this.flockRecordsService.getWeightStats(flockId, farmId),

      this.flockRecordsService.getEggStats(flockId, farmId),

    ]);

    const first = weightStats.firstWeighedRecord;

    const latest = weightStats.latestWeighedRecord;

    /*

     * We intentionally DO NOT calculate FCR using:

     *

     * totalFeed / (weightGainPerBird * currentCount)

     *

     * because currentCount is today's population and may be very

     * different from the population throughout the weighing window.

     *

     * That calculation creates false precision.

     */

    if (first && latest) {

      const firstDate = this.asDate(first.recordDate);

      const latestDate = this.asDate(latest.recordDate);

      const daysBetween = this.calendarDaysBetween(firstDate, latestDate);

      // FIX (TS2339): first/latest here are weightStats.firstWeighedRecord/

      // latestWeighedRecord — a flat { recordDate, averageWeightKg } shape,

      // same as used correctly a few lines above in getFlockSummary. There

      // is no .growthRecord nesting on this type (that nesting only exists

      // on FlockRecord entities from getRecentApprovedRecords, used further down

      // in getGrowthTrend/forecastGrowth — a different type entirely).

      const firstWeight = Number(first.averageWeightKg);

      const latestWeight = Number(latest.averageWeightKg);

      const weightGain = latestWeight - firstWeight;

      if (daysBetween > 0 && weightGain > 0) {

        /*

         * This is explicitly an ESTIMATED FCR.

         *

         * We use average population over the window rather than

         * today's population. It is still an approximation because

         * feed intake and population may vary between records.

         */

        const initialCount = Number(flock.initialCount);

        const currentCount = Number(flock.currentCount);

        const averagePopulation = (initialCount + currentCount) / 2;

        const totalWeightGainKg = weightGain * averagePopulation;

        const totalFeedKg = Number(stats.totalFeedKg ?? 0);

        if (totalWeightGainKg > 0 && totalFeedKg >= 0) {

          return {

            metric: 'estimated_feed_conversion_ratio' as const,

            available: true,

            value: this.round(totalFeedKg / totalWeightGainKg, 2),

            caveat:

              'Approximate only. Feed is aggregated across the flock while weight gain is based on average bird weight. Population is estimated using the midpoint between initial and current birds.',

            basis: {

              totalFeedKg,

              weightGainPerBirdKg: this.round(weightGain, 3),

              estimatedAveragePopulation: this.round(averagePopulation, 0),

              firstWeighedOn: this.toDateString(first.recordDate),

              latestWeighedOn: this.toDateString(latest.recordDate),

              daysBetween,

            },

          };

        }

      }

    }

    // ==========================================================================

    // LAYER / EGG EFFICIENCY

    // ==========================================================================

    const totalEggs = Number(eggStats.totalEggs ?? 0);

    const totalFeedKg = Number(stats.totalFeedKg ?? 0);

    if (totalEggs > 0 && totalFeedKg >= 0) {

      const dozens = totalEggs / 12;

      return {

        metric: 'feed_per_dozen_eggs' as const,

        available: true,

        value: this.round(totalFeedKg / dozens, 2),

        basis: {

          totalFeedKg,

          totalEggs,

          dozensProduced: this.round(dozens, 2),

        },

      };

    }

    return {

      metric: null,

      available: false,

      reason:

        'Not enough data yet — need at least two weighed records showing positive weight gain, or eggs collected.',

    };

  }

  // ==========================================================================

  // EGG PRODUCTION TREND

  // ==========================================================================

  /**
   * Egg production trend for a flock.
   *
   * With a `range`, the window is the reporting period itself (records dated
   * inside it). Without one, it is the legacy "last N approved records"
   * window — which says nothing about *when* those records were, so callers
   * describing a period must pass `range`.
   */
  async getEggProductionTrend(
    flockId: string,
    farmId: string,
    days = 7,
    range?: { from: string; to: string },
  ) {
    const flock = await this.flockService.getFlock(flockId, farmId);

    const records = range
      ? await this.flockRecordsService.getApprovedRecordsBetween(
          flockId,
          farmId,
          range.from,
          range.to,
        )
      : await this.flockRecordsService.getRecentApprovedRecords(
          flockId,
          farmId,
          days,
        );

    const withEggs = records

      .filter((record) => record.eggCollection != null)

      .sort(

        (a, b) =>

          this.asDate(a.recordDate).getTime() -

          this.asDate(b.recordDate).getTime(),

      );

    if (!withEggs.length) {

      return {

        available: false,

        reason: 'No egg collections in the selected window',

      };

    }

    const initialCount = Number(flock.initialCount ?? 0);
    const currentCount = Number(flock.currentCount ?? 0);
    const daily = await Promise.all(
      withEggs.map(async (record) => {
        const recordDate = this.toDateString(record.recordDate);
        const populationAtStartOfDay = await this.getPopulationForDate(
          flockId,
          farmId,
          initialCount,
          currentCount,
          this.asDate(record.recordDate),
        );
        const totalEggs = Number(record.eggCollection?.totalEggs ?? 0);
        const productionRatePercent = this.calculateProductionRate(
          totalEggs,
          populationAtStartOfDay,
        );

        return {
          recordDate,
          totalEggs,
          trays: this.round(
            Number(record.eggCollection?.totalTrayEquivalent ?? 0),
            2,
          ),
          populationAtStartOfDay,
          productionRatePercent,
        };
      }),
    );

    const avgEggsPerDay = daily.length

      ? daily.reduce((sum, item) => sum + item.totalEggs, 0) / daily.length

      : 0;

    // When the caller pinned a period, report THAT period's length; `days`
    // only describes the legacy last-N-records window.
    const windowDays = range

      ? this.calendarDaysBetween(this.asDate(range.from), this.asDate(range.to)) +
        1

      : days;

    return {

      available: true,

      windowDays,

      recordsWithEggs: daily.length,

      daily,

      avgEggsPerDay: this.round(avgEggsPerDay, 1),

      projectedEggsPerWeek: Math.round(avgEggsPerDay * 7),

    };

  }

  // ==========================================================================

  // GROWTH TREND

  // ==========================================================================

  async getGrowthTrend(flockId: string, farmId: string, days = 14) {

    await this.flockService.getFlock(flockId, farmId);

    const records = await this.flockRecordsService.getRecentApprovedRecords(

      flockId,

      farmId,

      days,

    );

    const weighed = records

      .filter((record) => record.growthRecord?.averageWeightKg != null)

      .sort(

        (a, b) =>

          this.asDate(a.recordDate).getTime() -

          this.asDate(b.recordDate).getTime(),

      );

    if (!weighed.length) {

      return {

        available: false,

        reason: 'No weight records in the selected window',

      };

    }

    const daily = weighed.map((record, index) => {

      const averageWeightKg = Number(record.growthRecord?.averageWeightKg);

      if (index === 0) {

        return {

          recordDate: this.toDateString(record.recordDate),

          averageWeightKg,

          dailyGainKg: null,

          daysSincePrevious: null,

        };

      }

      const previous = weighed[index - 1];

      const daysSincePrevious = this.calendarDaysBetween(

        this.asDate(previous.recordDate),

        this.asDate(record.recordDate),

      );

      const previousWeightKg = Number(previous.growthRecord?.averageWeightKg);

      const gainKg = averageWeightKg - previousWeightKg;

      return {

        recordDate: this.toDateString(record.recordDate),

        averageWeightKg,

        dailyGainKg: this.round(gainKg / Math.max(1, daysSincePrevious), 3),

        daysSincePrevious,

      };

    });

    const first = weighed[0];

    const latest = weighed[weighed.length - 1];

    const totalDays = this.calendarDaysBetween(

      this.asDate(first.recordDate),

      this.asDate(latest.recordDate),

    );

    const weightChangeKg =

      Number(latest.growthRecord?.averageWeightKg) -

      Number(first.growthRecord?.averageWeightKg);

    const averageDailyGainKg =

      totalDays > 0 ? weightChangeKg / totalDays : null;

    return {

      available: true,

      windowDays: days,

      recordsCount: weighed.length,

      firstWeighedOn: this.toDateString(first.recordDate),

      latestWeighedOn: this.toDateString(latest.recordDate),

      firstAverageWeightKg: Number(first.growthRecord?.averageWeightKg),

      latestAverageWeightKg: Number(latest.growthRecord?.averageWeightKg),

      weightChangeKg: this.round(weightChangeKg, 3),

      totalDays,

      averageDailyGainKg:

        averageDailyGainKg !== null ? this.round(averageDailyGainKg, 3) : null,

      daily,

    };

  }

  // ==========================================================================

  // GROWTH FORECAST

  // ==========================================================================

  async forecastGrowth(

    flockId: string,

    farmId: string,

    targetWeightKg: number,

  ) {

    if (!Number.isFinite(targetWeightKg) || targetWeightKg <= 0) {

      throw new BadRequestException('targetWeightKg must be a positive number');

    }

    await this.flockService.getFlock(flockId, farmId);

    const records = await this.flockRecordsService.getRecentApprovedRecords(

      flockId,

      farmId,

      14,

    );

    const weighed = records

      .filter((record) => record.growthRecord?.averageWeightKg != null)

      .sort(

        (a, b) =>

          this.asDate(a.recordDate).getTime() -

          this.asDate(b.recordDate).getTime(),

      );

    if (weighed.length < 2) {

      return {

        available: false,

        reason: 'Need at least two weighed records to project a growth trend',

      };

    }

    const oldest = weighed[0];

    const newest = weighed[weighed.length - 1];

    const daysBetween = this.calendarDaysBetween(

      this.asDate(oldest.recordDate),

      this.asDate(newest.recordDate),

    );

    if (daysBetween <= 0) {

      return {

        available: false,

        reason:

          'Weight records must span more than one day to calculate a growth rate',

      };

    }

    const oldestWeightKg = Number(oldest.growthRecord?.averageWeightKg);

    const newestWeightKg = Number(newest.growthRecord?.averageWeightKg);

    const weightChangeKg = newestWeightKg - oldestWeightKg;

    const dailyGainKg = weightChangeKg / daysBetween;

    const confidence = this.forecastConfidence(weighed.length, daysBetween);

    if (dailyGainKg <= 0) {

      return {

        available: false,

        reason:

          'No positive weight gain in recent records — check feed, health and measurement consistency before trusting a forecast',

        confidence,

        currentAvgWeightKg: newestWeightKg,

        weightChangeKg: this.round(weightChangeKg, 3),

        observedDays: daysBetween,

      };

    }

    const remainingKg = targetWeightKg - newestWeightKg;

    if (remainingKg <= 0) {

      return {

        available: true,

        confidence,

        alreadyAtTarget: true,

        currentAvgWeightKg: newestWeightKg,

        targetWeightKg,

        observedDailyGainKg: this.round(dailyGainKg, 3),

      };

    }

    const estimatedDaysToTarget = Math.ceil(remainingKg / dailyGainKg);

    return {

      available: true,

      confidence,

      alreadyAtTarget: false,

      currentAvgWeightKg: newestWeightKg,

      targetWeightKg,

      observedDailyGainKg: this.round(dailyGainKg, 3),

      observedDays: daysBetween,

      weightChangeKg: this.round(weightChangeKg, 3),

      estimatedDaysToTarget,

      estimatedReadyDate: new Date(

        Date.now() + estimatedDaysToTarget * 86_400_000,

      ),

    };

  }

  // ==========================================================================

  // POPULATION

  // ==========================================================================

  /**
   * Today's operational metrics use the current flock population. Historical
   * metrics reconstruct population from approved losses before the date.
   */
  private async getPopulationForDate(
    flockId: string,
    farmId: string,
    initialCount: number,
    currentCount: number,
    date: Date,
  ): Promise<number> {
    if (this.toDateString(date) === this.toDateString(new Date())) {
      return Math.max(0, currentCount);
    }

    const snapshot = await this.getPopulationAtStartOfDay(
      flockId,
      farmId,
      initialCount,
      date,
    );
    return snapshot.populationAtStartOfDay;
  }

  private async getPopulationAtStartOfDay(

    flockId: string,

    farmId: string,

    initialCount: number,

    date: Date,

  ): Promise<PopulationSnapshot> {

    const baseline = await this.flockRecordsService.getCumulativeLossBefore(

      flockId,

      farmId,

      date,

    );

    const mortalityBeforeDay = Number(baseline.mortality ?? 0);

    const cullsBeforeDay = Number(baseline.culls ?? 0);

    return {

      // FIX (TS2554): calculatePopulationAtStartOfDay takes exactly 2

      // args (initialCount + one combined loss figure) — confirmed by

      // its own signature below, and by getEggProductionTrend already

      // calling it correctly that way (pre-summing mortality+culls into

      // a single runningLoss before passing it in). This call site was

      // the one that drifted, passing mortality and culls separately as

      // a 3rd argument. Summed here to match the established pattern.

      populationAtStartOfDay: this.calculatePopulationAtStartOfDay(

        initialCount,

        mortalityBeforeDay + cullsBeforeDay,

      ),

      mortalityBeforeDay,

      cullsBeforeDay,

    };

  }

  private calculatePopulationAtStartOfDay(

    initialCount: number,

    totalLossBeforeDay: number,

  ): number {

    return Math.max(0, initialCount - totalLossBeforeDay);

  }

  // ==========================================================================

  // PRODUCTION

  // ==========================================================================

  private calculateProductionRate(

    eggsCollected: number,

    populationAtStartOfDay: number,

  ): number | null {

    if (populationAtStartOfDay <= 0) {

      return null;

    }

    return this.round((eggsCollected / populationAtStartOfDay) * 100, 1);

  }

  private averageEggs(records: Array<FlockRecord>): number | null {

    if (!records.length) {

      return null;

    }

    return this.round(

      records.reduce(

        (sum, record) => sum + Number(record.eggCollection?.totalEggs ?? 0),

        0,

      ) / records.length,

      1,

    );

  }

  // ==========================================================================

  // NUMBERS

  // ==========================================================================

  private percentOf(part: number, whole: number): number {

    if (!Number.isFinite(part) || !Number.isFinite(whole) || whole <= 0) {

      return 0;

    }

    return this.round((part / whole) * 100, 1);

  }

  private round(value: number, decimals = 2): number {

    if (!Number.isFinite(value)) {

      return 0;

    }

    const factor = 10 ** decimals;

    return Math.round(value * factor) / factor;

  }

  // ==========================================================================

  // DATES

  // ==========================================================================

  private asDate(value: Date | string): Date {

    if (value instanceof Date) {

      if (Number.isNaN(value.getTime())) {

        throw new BadRequestException('Invalid date value');

      }

      return value;

    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {

      throw new BadRequestException(`Invalid date value: ${value}`);

    }

    return date;

  }

  /**

   * Database records represent farming dates, not timestamps.

   *

   * Using the UTC millisecond difference can produce incorrect day

   * counts around timezone boundaries and daylight-saving transitions.

   *

   * Normalize both dates to their calendar date before calculating

   * elapsed farming days.

   */

  private addCalendarDays(date: string, amount: number): string {
    const utc = new Date(`${date}T00:00:00.000Z`);
    utc.setUTCDate(utc.getUTCDate() + amount);
    return utc.toISOString().slice(0, 10);
  }

  private calendarDaysBetween(from: Date, to: Date): number {

    const fromDate = this.toDateString(from);

    const toDate = this.toDateString(to);

    const fromUtc = Date.parse(`${fromDate}T00:00:00Z`);

    const toUtc = Date.parse(`${toDate}T00:00:00Z`);

    return Math.max(0, Math.round((toUtc - fromUtc) / 86_400_000));

  }

  private toDateString(value: Date | string): string {

    if (typeof value === 'string') {

      return value.slice(0, 10);

    }

    return value.toISOString().slice(0, 10);

  }

  // ==========================================================================

  // FORECAST

  // ==========================================================================

  private forecastConfidence(

    weighedRecordCount: number,

    observedDays: number,

  ): ForecastConfidence {

    if (weighedRecordCount >= 6 && observedDays >= 10) {

      return 'strong';

    }

    if (weighedRecordCount >= 3 && observedDays >= 5) {

      return 'moderate';

    }

    return 'low';

  }

  // ==========================================================================

  // MORTALITY TREND

  // ==========================================================================

  async getMortalityTrend(

    flockId: string,

    farmId: string,

    days = 7,

  ): Promise<

    | {

        available: true;

        windowDays: number;

        previousMortalityPercent: number;

        currentMortalityPercent: number;

        percentChange: number | null;

        trendDirection: 'up' | 'down' | 'flat';

        dateRange: {

          currentStart: string;

          currentEnd: string;

          previousStart: string;

          previousEnd: string;

        };

      }

    | {

        available: false;

        reason: string;

      }

  > {

    const flock = await this.flockService.getFlock(flockId, farmId);

    const records = await this.flockRecordsService.getRecentApprovedRecords(

      flockId,

      farmId,

      days * 2,

    );

    if (!records.length) {

      return {

        available: false,

        reason: 'No approved records in the selected window',

      };

    }

    const ordered = [...records].sort(

      (a, b) =>

        this.asDate(a.recordDate).getTime() -

        this.asDate(b.recordDate).getTime(),

    );

    const currentWindowStart = this.asDate(

      ordered[ordered.length - 1].recordDate,

    );

    const previousWindowEnd = new Date(currentWindowStart.getTime());

    previousWindowEnd.setDate(previousWindowEnd.getDate() - 1);

    const previousWindowStart = new Date(previousWindowEnd.getTime());

    previousWindowStart.setDate(previousWindowStart.getDate() - days + 1);

    const currentWindow = ordered.filter(

      (record) =>

        this.asDate(record.recordDate) >=

          new Date(

            currentWindowStart.getTime() - days * 86_400_000 + 86_400_000,

          ) && this.asDate(record.recordDate) <= currentWindowStart,

    );

    const previousWindow = ordered.filter(

      (record) =>

        this.asDate(record.recordDate) >= previousWindowStart &&

        this.asDate(record.recordDate) <= previousWindowEnd,

    );

    const currentMortality = currentWindow.reduce(

      (sum, record) => sum + Number(record.mortalityCount ?? 0),

      0,

    );

    const previousMortality = previousWindow.reduce(

      (sum, record) => sum + Number(record.mortalityCount ?? 0),

      0,

    );

    const initialCount = Number(flock.initialCount ?? 0);

    const currentMortalityPercent =

      initialCount > 0 ? this.percentOf(currentMortality, initialCount) : 0;

    const previousMortalityPercent =

      initialCount > 0 ? this.percentOf(previousMortality, initialCount) : 0;

    const percentChange =

      previousMortalityPercent === 0

        ? currentMortalityPercent === 0

          ? 0

          : null

        : ((currentMortalityPercent - previousMortalityPercent) /

            previousMortalityPercent) *

          100;

    return {

      available: true,

      windowDays: days,

      previousMortalityPercent,

      currentMortalityPercent,

      percentChange,

      trendDirection:

        percentChange === null

          ? 'flat'

          : percentChange > 0

            ? 'up'

            : percentChange < 0

              ? 'down'

              : 'flat',

      dateRange: {

        currentStart: this.toDateString(

          new Date(currentWindowStart.getTime() - (days - 1) * 86_400_000),

        ),

        currentEnd: this.toDateString(currentWindowStart),

        previousStart: this.toDateString(previousWindowStart),

        previousEnd: this.toDateString(previousWindowEnd),

      },

    };

  }

  // ==========================================================================

  // FEED TREND

  // ==========================================================================

  async getFeedTrend(

    flockId: string,

    farmId: string,

    days = 7,

  ): Promise<

    | {

        available: true;

        windowDays: number;

        previousFeedPerBirdGrams: number;

        currentFeedPerBirdGrams: number;

        percentChange: number | null;

        trendDirection: 'up' | 'down' | 'flat';

      }

    | {

        available: false;

        reason: string;

      }

  > {

    const flock = await this.flockService.getFlock(flockId, farmId);

    const records = await this.flockRecordsService.getRecentApprovedRecords(

      flockId,

      farmId,

      days * 2,

    );

    if (!records.length) {

      return {

        available: false,

        reason: 'No approved feed records in the selected window',

      };

    }

    const ordered = [...records].sort(

      (a, b) =>

        this.asDate(a.recordDate).getTime() -

        this.asDate(b.recordDate).getTime(),

    );

    const currentWindowStart = this.asDate(

      ordered[ordered.length - 1].recordDate,

    );

    const previousWindowEnd = new Date(currentWindowStart.getTime());

    previousWindowEnd.setDate(previousWindowEnd.getDate() - 1);

    const previousWindowStart = new Date(previousWindowEnd.getTime());

    previousWindowStart.setDate(previousWindowStart.getDate() - days + 1);

    const currentWindow = ordered.filter(
      (record) =>
        record.feedConsumedKg != null &&
        this.asDate(record.recordDate) >=
          new Date(
            currentWindowStart.getTime() - days * 86_400_000 + 86_400_000,
          ) && this.asDate(record.recordDate) <= currentWindowStart,
    );

    const previousWindow = ordered.filter(
      (record) =>
        record.feedConsumedKg != null &&
        this.asDate(record.recordDate) >= previousWindowStart &&
        this.asDate(record.recordDate) <= previousWindowEnd,
    );

    const calculateAverageFeed = async (window: FlockRecord[]) => {

      if (!window.length) return 0;

      const total = await window.reduce(async (sumPromise, record) => {

        const sum = await sumPromise;

        const populationAtStart = await this.getPopulationForDate(
          flockId,
          farmId,
          Number(flock.initialCount ?? 0),
          Number(flock.currentCount ?? 0),
          this.asDate(record.recordDate),
        );

        const feedKg = Number(record.feedConsumedKg ?? 0);

        return (

          sum +

          (populationAtStart > 0 ? (feedKg / populationAtStart) * 1000 : 0)

        );

      }, Promise.resolve(0));

      return total / window.length;

    };

    const currentFeedPerBird = await calculateAverageFeed(currentWindow);

    const previousFeedPerBird = await calculateAverageFeed(previousWindow);

    const percentChange =

      previousFeedPerBird === 0

        ? currentFeedPerBird === 0

          ? 0

          : null

        : ((currentFeedPerBird - previousFeedPerBird) / previousFeedPerBird) *

          100;

    return {

      available: true,

      windowDays: days,

      previousFeedPerBirdGrams: previousFeedPerBird,

      currentFeedPerBirdGrams: currentFeedPerBird,

      percentChange,

      trendDirection:

        percentChange === null

          ? 'flat'

          : percentChange > 0

            ? 'up'

            : percentChange < 0

              ? 'down'

              : 'flat',

    };

  }

}
