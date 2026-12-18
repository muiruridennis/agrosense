// portfolio/portfolio.queries.ts
//
// The only place in the Portfolio module that talks to the database directly.
//
// Nothing else exposes these two aggregates yet. They live here, behind named
// methods, so PortfolioService stays orchestration-only; the right long-term
// home is FlockRecordsService (flock stats) and FinanceReportsService (feed
// costing coverage).

import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { CostEntry } from '../finance/entities';
import { CostEntryType } from '../finance/enums/finance.enums';
import { CostCategory } from '../finance/enums/cost-category.enum';
import { FlockRecord } from '../flock-records/entities/flock-record.entity';
import { RecordStatus } from '../flock-records/enums/record-status.enum';

import { FEED_COSTING_COMPLETE_PCT } from './portfolio.constants';
import type {
  DailyFeedRow,
  FlockCumulativeStats,
} from './types/portfolio.internal.types';
import type { CostsQuality } from './types/portfolio.types';

@Injectable()
export class PortfolioQueries {
  private readonly logger = new Logger(PortfolioQueries.name);

  constructor(private readonly dataSource: DataSource) {}

  /**
   * Per flock: approved-record count, mortality of the latest approved record,
   * and eggs of the latest approved record THAT HAS an egg collection.
   *
   * Latest rows use Postgres DISTINCT ON, so one row per flock comes back
   * instead of every approved record.
   */
  async loadFlockCumulativeStats(
    flockIds: string[],
    farmId: string,
  ): Promise<Map<string, FlockCumulativeStats>> {
    const result = new Map<string, FlockCumulativeStats>();
    if (!flockIds.length) return result;

    const approved = () =>
      this.dataSource
        .getRepository(FlockRecord)
        .createQueryBuilder('r')
        .innerJoin('r.flock', 'f')
        .innerJoin('f.house', 'h')
        .where('r.status = :status', { status: RecordStatus.APPROVED })
        .andWhere('r.flockId IN (:...flockIds)', { flockIds })
        .andWhere('h.farmId = :farmId', { farmId });

    const [counts, latest, latestEggs] = await Promise.all([
      approved()
        .select('r.flockId', 'flockId')
        .addSelect('COUNT(*)', 'recordCount')
        .groupBy('r.flockId')
        .getRawMany<{ flockId: string; recordCount: string }>(),

      approved()
        .distinctOn(['r.flockId'])
        .select('r.flockId', 'flockId')
        .addSelect('r.mortalityCount', 'mortality')
        .orderBy('r.flockId')
        .addOrderBy('r.recordDate', 'DESC')
        .getRawMany<{ flockId: string; mortality: string | null }>(),

      approved()
        .innerJoin('r.eggCollection', 'egg')
        .distinctOn(['r.flockId'])
        .select('r.flockId', 'flockId')
        .addSelect(
          '(COALESCE(egg.morningEggs, 0) + COALESCE(egg.afternoonEggs, 0) + COALESCE(egg.eveningEggs, 0))',
          'eggs',
        )
        .orderBy('r.flockId')
        .addOrderBy('r.recordDate', 'DESC')
        .getRawMany<{ flockId: string; eggs: string | null }>(),
    ]);

    for (const row of counts) {
      result.set(row.flockId, {
        recordCount: parseInt(row.recordCount, 10) || 0,
        latestEggs: null,
        latestMortality: null,
      });
    }

    for (const row of latest) {
      const entry = result.get(row.flockId);
      if (entry)
        entry.latestMortality = parseInt(row.mortality ?? '0', 10) || 0;
    }

    for (const row of latestEggs) {
      const entry = result.get(row.flockId);
      if (entry) entry.latestEggs = parseInt(row.eggs ?? '0', 10) || 0;
    }

    return result;
  }

  /**
   * Share of recorded feed (kg) that has a STOCK_USAGE cost entry.
   *
   * Assumes feed STOCK_USAGE quantities are stored in kg, the same unit as
   * FlockRecord.feedConsumedKg. If feed stock is ever tracked in bags, convert
   * here before comparing.
   */
  async loadFeedCostingCoverage(
    farmIds: string[],
    from: string,
    to: string,
  ): Promise<CostsQuality> {
    if (!farmIds.length) {
      return {
        coverage: null,
        status: 'unavailable',
        reason: 'Finance access is not available for these farms',
      };
    }

    try {
      const recordedRow = await this.dataSource
        .getRepository(FlockRecord)
        .createQueryBuilder('r')
        .innerJoin('r.flock', 'f')
        .innerJoin('f.house', 'h')
        .select('COALESCE(SUM(r.feedConsumedKg), 0)', 'total')
        .where('r.status = :status', { status: RecordStatus.APPROVED })
        .andWhere('r.recordDate BETWEEN :from AND :to', { from, to })
        .andWhere('h.farmId IN (:...farmIds)', { farmIds })
        .getRawOne<{ total: string }>();

      const recordedKg = parseFloat(recordedRow?.total ?? '0') || 0;

      // Nothing to cost, so there is no gap to report.
      if (recordedKg === 0) {
        return { coverage: null, status: 'complete', reason: null };
      }

      const costedRow = await this.dataSource
        .getRepository(CostEntry)
        .createQueryBuilder('c')
        .select('COALESCE(SUM(c.quantity), 0)', 'total')
        .where('c.farmId IN (:...farmIds)', { farmIds })
        .andWhere('c.entryType = :type', { type: CostEntryType.STOCK_USAGE })
        .andWhere('c.category = :category', { category: CostCategory.FEED })
        .andWhere('c.voidedAt IS NULL')
        .andWhere('c.entryDate BETWEEN :from AND :to', { from, to })
        .getRawOne<{ total: string }>();

      const costedKg = parseFloat(costedRow?.total ?? '0') || 0;
      const coverage = Math.min(
        100,
        Math.round((costedKg / recordedKg) * 1000) / 10,
      );

      if (coverage >= FEED_COSTING_COMPLETE_PCT) {
        return { coverage, status: 'complete', reason: null };
      }

      if (coverage > 0) {
        return {
          coverage,
          status: 'partial',
          reason: `${coverage}% of recorded feed has been costed — profit may be overstated`,
        };
      }

      return {
        coverage: 0,
        status: 'unavailable',
        reason: 'Feed was consumed but never costed through inventory',
      };
    } catch (error) {
      this.logger.error(
        'Feed costing coverage failed',
        error instanceof Error ? error.stack : String(error),
      );

      return {
        coverage: null,
        status: 'unavailable',
        reason: 'Feed costing coverage could not be computed',
      };
    }
  }
  /**
   * Approved feed (kg) per flock per day. A record with no feed value is left
   * out, so "feed not recorded" stays different from "0 kg recorded".
   */
  async loadDailyFeed(
    flockIds: string[],
    from: string,
    to: string,
  ): Promise<DailyFeedRow[]> {
    if (!flockIds.length) return [];

    const rows = await this.dataSource
      .getRepository(FlockRecord)
      .createQueryBuilder('r')
      .select('r.flockId', 'flockId')
      .addSelect("to_char(r.recordDate, 'YYYY-MM-DD')", 'date')
      .addSelect('SUM(r.feedConsumedKg)', 'feedKg')
      .where('r.status = :status', { status: RecordStatus.APPROVED })
      .andWhere('r.flockId IN (:...flockIds)', { flockIds })
      .andWhere('r.recordDate BETWEEN :from AND :to', { from, to })
      .andWhere('r.feedConsumedKg IS NOT NULL')
      .groupBy('r.flockId')
      .addGroupBy('r.recordDate')
      .getRawMany<{ flockId: string; date: string | Date; feedKg: string }>();

    return rows.map((row) => ({
      flockId: row.flockId,
      date: String(row.date).slice(0, 10),
      feedKg: parseFloat(row.feedKg) || 0,
    }));
  }
}
