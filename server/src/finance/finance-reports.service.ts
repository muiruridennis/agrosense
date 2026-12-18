import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager, SelectQueryBuilder } from 'typeorm';

import {
  BudgetLine,
  CostEntry,
  FinancePayment,
  FinanceSettings,
  RevenueEntry,
} from './entities';
import {
  CostCategory,
  DIRECT_COST_CATEGORIES,
  LUMPY_COST_CATEGORIES,
} from './enums/cost-category.enum';
import { RevenueCategory } from './enums/revenue-category.enum';
import {
  CostEntryType,
  EGGS_PER_TRAY,
  PaymentDirection,
  PaymentMethod,
} from './enums/finance.enums';
import { FlockGateway } from './integrations/flock.gateway';
import {
  addDaysISO,
  assertPeriod,
  daysBetweenISO,
  monthOf,
  pct,
  pctChange,
  periodRange,
  previousRange,
  resolveRange,
  round1,
  round2,
  todayISO,
} from './utils/finance.utils';

interface RawCategory {
  category: string;
  amount: string | null;
  entries: string;
}

export interface CategoryAmount<C extends string = string> {
  category: C;
  amount: number;
  entries: number;
  /** Share of the section total, percent. */
  share: number | null;
}

export interface Pnl {
  from: string;
  to: string;
  revenue: {
    total: number;
    byCategory: Array<CategoryAmount<RevenueCategory>>;
  };
  costs: {
    total: number;
    direct: number;
    overhead: number;
    byCategory: Array<CategoryAmount<CostCategory> & { isDirect: boolean }>;
  };
  grossProfit: number;
  grossMargin: number | null;
  operatingProfit: number;
  operatingMargin: number | null;
  /** Stock bought in the period. Informational: this is cash/payable, not an expense. */
  stockPurchased: number;
}

export interface AgingItem {
  id: string;
  counterparty: string | null;
  documentNumber: string | null;
  category: string;
  entryDate: string;
  dueDate: string;
  total: number;
  paid: number;
  outstanding: number;
  daysOverdue: number;
  bucket: 'not_due' | 'days_1_30' | 'days_31_60' | 'days_61_plus';
  relatedFlockId: string | null;
}

export interface AgingReport {
  asOf: string;
  totalOutstanding: number;
  buckets: {
    notDue: number;
    days1to30: number;
    days31to60: number;
    days61plus: number;
  };
  byCounterparty: Array<{
    counterparty: string;
    outstanding: number;
    oldestDaysOverdue: number;
  }>;
  items: AgingItem[];
  truncated: boolean;
}

const num = (v: string | null | undefined): number => parseFloat(v ?? '0') || 0;
const sum = (xs: number[]): number => round2(xs.reduce((a, b) => a + b, 0));
const P_L_TYPES = [CostEntryType.EXPENSE, CostEntryType.STOCK_USAGE];

/**
 * All reports are live SQL over the ledger: no cached summaries, so a number
 * can never be stale or disagree with the entries behind it.
 *
 * Basis (stated in every response):
 *  - Profit is ACCRUAL: revenue when sold, costs when incurred (stock when used).
 *  - Cash is by PAYMENT date and is never called profit.
 *  - Operating profit is before depreciation and tax (not tracked yet).
 */
@Injectable()
export class FinanceReportsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly flocks: FlockGateway,
  ) {}

  private get db(): EntityManager {
    return this.dataSource.manager;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Building blocks
  // ───────────────────────────────────────────────────────────────────────────

  private revenueQb(
    farmId: string,
    from?: string,
    to?: string,
  ): SelectQueryBuilder<RevenueEntry> {
    const qb = this.db
      .getRepository(RevenueEntry)
      .createQueryBuilder('r')
      .where('r.farmId = :farmId', { farmId })
      .andWhere('r.voidedAt IS NULL');
    if (from) qb.andWhere('r.entryDate >= :from', { from });
    if (to) qb.andWhere('r.entryDate <= :to', { to });
    return qb;
  }

  private costQb(
    farmId: string,
    from?: string,
    to?: string,
    types: CostEntryType[] = P_L_TYPES,
  ): SelectQueryBuilder<CostEntry> {
    const qb = this.db
      .getRepository(CostEntry)
      .createQueryBuilder('c')
      .where('c.farmId = :farmId', { farmId })
      .andWhere('c.voidedAt IS NULL')
      .andWhere('c.entryType IN (:...types)', { types });
    if (from) qb.andWhere('c.entryDate >= :from', { from });
    if (to) qb.andWhere('c.entryDate <= :to', { to });
    return qb;
  }

  /** Profit and loss for a date range. */
  async computePnl(farmId: string, from: string, to: string): Promise<Pnl> {
    const [costRows, revRows, purchased] = await Promise.all([
      this.costQb(farmId, from, to)
        .select('c.category', 'category')
        .addSelect('SUM(c.totalAmount)', 'amount')
        .addSelect('COUNT(*)', 'entries')
        .groupBy('c.category')
        .getRawMany<RawCategory>(),
      this.revenueQb(farmId, from, to)
        .select('r.category', 'category')
        .addSelect('SUM(r.totalAmount)', 'amount')
        .addSelect('COUNT(*)', 'entries')
        .groupBy('r.category')
        .getRawMany<RawCategory>(),
      this.costQb(farmId, from, to, [CostEntryType.STOCK_PURCHASE])
        .select('COALESCE(SUM(c.totalAmount), 0)', 'amount')
        .getRawOne<{ amount: string }>(),
    ]);

    const revItems = revRows.map((r) => ({
      category: r.category as RevenueCategory,
      amount: round2(num(r.amount)),
      entries: parseInt(r.entries, 10),
    }));
    const costItems = costRows.map((r) => ({
      category: r.category as CostCategory,
      amount: round2(num(r.amount)),
      entries: parseInt(r.entries, 10),
    }));
    const revenueTotal = sum(revItems.map((i) => i.amount));
    const costTotal = sum(costItems.map((i) => i.amount));
    const direct = sum(
      costItems
        .filter((i) => DIRECT_COST_CATEGORIES.has(i.category))
        .map((i) => i.amount),
    );
    const grossProfit = round2(revenueTotal - direct);
    const operatingProfit = round2(revenueTotal - costTotal);

    return {
      from,
      to,
      revenue: {
        total: revenueTotal,
        byCategory: revItems
          .map((i) => ({ ...i, share: pct(i.amount, revenueTotal) }))
          .sort((a, b) => b.amount - a.amount),
      },
      costs: {
        total: costTotal,
        direct,
        overhead: round2(costTotal - direct),
        byCategory: costItems
          .map((i) => ({
            ...i,
            share: pct(i.amount, costTotal),
            isDirect: DIRECT_COST_CATEGORIES.has(i.category),
          }))
          .sort((a, b) => b.amount - a.amount),
      },
      grossProfit,
      grossMargin: pct(grossProfit, revenueTotal),
      operatingProfit,
      operatingMargin: pct(operatingProfit, revenueTotal),
      stockPurchased: round2(num(purchased?.amount)),
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Summary (P&L + cash + what is owed), with comparison to the previous period
  // ───────────────────────────────────────────────────────────────────────────

  async getSummary(
    farmId: string,
    fromQ?: string,
    toQ?: string,
    compare = true,
    /** Overrides the default equal-length previous range (e.g. same days last month). */
    comparison?: { from: string; to: string },
  ) {
    const range = resolveRange(fromQ, toQ);
    const [current, cash, receivables, payables] = await Promise.all([
      this.computePnl(farmId, range.from, range.to),
      this.cashMovement(farmId, range.from, range.to),
      this.outstandingTotal(farmId, 'revenue'),
      this.outstandingTotal(farmId, 'cost'),
    ]);

    let previous:
      | (Pnl & {
          change: Record<string, number | null>;
          comparisonRange: { from: string; to: string };
        })
      | null = null;
    if (compare) {
      const prevRange = comparison ?? previousRange(range.from, range.to);
      const p = await this.computePnl(farmId, prevRange.from, prevRange.to);
      previous = {
        ...p,
        comparisonRange: prevRange,
        change: {
          revenuePercent: pctChange(current.revenue.total, p.revenue.total),
          costsPercent: pctChange(current.costs.total, p.costs.total),
          operatingProfitChange: round2(
            current.operatingProfit - p.operatingProfit,
          ),
          operatingMarginPoints:
            current.operatingMargin !== null && p.operatingMargin !== null
              ? round1(current.operatingMargin - p.operatingMargin)
              : null,
        },
      };
    }

    return {
      basis: 'accrual',
      currency: 'KES',
      period: {
        from: range.from,
        to: range.to,
        days: daysBetweenISO(range.from, range.to) + 1,
      },
      ...current,
      cash,
      receivablesOutstanding: receivables,
      payablesOutstanding: payables,
      previous,
      notes: [
        'Profit is on an accrual basis: sales when sold, costs when incurred. Feed and medicine are costed when used from inventory, not when bought.',
        'Operating profit is before depreciation and tax. Cash movement is shown separately and is not profit.',
      ],
    };
  }

  /** Cash in/out by payment date, with where it came from and went to. */
  async getCashFlow(farmId: string, fromQ?: string, toQ?: string) {
    const range = resolveRange(fromQ, toQ);
    const rows = await this.db
      .getRepository(FinancePayment)
      .createQueryBuilder('p')
      .leftJoin('p.costEntry', 'c')
      .leftJoin('p.revenueEntry', 'r')
      .select('p.direction', 'direction')
      .addSelect('p.method', 'method')
      .addSelect('COALESCE(c.category::text, r.category::text)', 'category')
      .addSelect('SUM(p.amount)', 'amount')
      .where('p.farmId = :farmId', { farmId })
      .andWhere('p.voidedAt IS NULL')
      .andWhere('p.paidDate BETWEEN :from AND :to', range)
      .groupBy('p.direction')
      .addGroupBy('p.method')
      .addGroupBy('COALESCE(c.category::text, r.category::text)')
      .getRawMany<{
        direction: PaymentDirection;
        method: PaymentMethod;
        category: string;
        amount: string;
      }>();

    const byMethod: Record<string, { in: number; out: number }> = {};
    const inByCategory: Record<string, number> = {};
    const outByCategory: Record<string, number> = {};
    let cashIn = 0;
    let cashOut = 0;
    for (const r of rows) {
      const amount = num(r.amount);
      byMethod[r.method] ??= { in: 0, out: 0 };
      if (r.direction === PaymentDirection.IN) {
        cashIn += amount;
        byMethod[r.method].in = round2(byMethod[r.method].in + amount);
        inByCategory[r.category] = round2(
          (inByCategory[r.category] ?? 0) + amount,
        );
      } else {
        cashOut += amount;
        byMethod[r.method].out = round2(byMethod[r.method].out + amount);
        outByCategory[r.category] = round2(
          (outByCategory[r.category] ?? 0) + amount,
        );
      }
    }
    return {
      basis: 'cash',
      currency: 'KES',
      period: range,
      cashIn: round2(cashIn),
      cashOut: round2(cashOut),
      netCash: round2(cashIn - cashOut),
      byMethod,
      inByCategory,
      outByCategory,
      notes: [
        'Cash out includes payments for stock purchases (feed, medicine bought), which are not expenses until the stock is used.',
        'Net cash is not profit.',
      ],
    };
  }

  private async cashMovement(farmId: string, from: string, to: string) {
    const rows = await this.db
      .getRepository(FinancePayment)
      .createQueryBuilder('p')
      .select('p.direction', 'direction')
      .addSelect('SUM(p.amount)', 'amount')
      .where('p.farmId = :farmId', { farmId })
      .andWhere('p.voidedAt IS NULL')
      .andWhere('p.paidDate BETWEEN :from AND :to', { from, to })
      .groupBy('p.direction')
      .getRawMany<{ direction: PaymentDirection; amount: string }>();
    const inn = round2(
      num(rows.find((r) => r.direction === PaymentDirection.IN)?.amount),
    );
    const out = round2(
      num(rows.find((r) => r.direction === PaymentDirection.OUT)?.amount),
    );
    return { in: inn, out, net: round2(inn - out) };
  }

  /** Money owed to us (revenue) or by us (cost entries that are payable), as of now. */
  private async outstandingTotal(
    farmId: string,
    kind: 'cost' | 'revenue',
  ): Promise<number> {
    const qb =
      kind === 'cost'
        ? this.db
            .getRepository(CostEntry)
            .createQueryBuilder('e')
            .andWhere('e.entryType IN (:...types)', {
              types: [CostEntryType.EXPENSE, CostEntryType.STOCK_PURCHASE],
            })
        : this.db.getRepository(RevenueEntry).createQueryBuilder('e');
    const row = await qb
      .select('COALESCE(SUM(e.totalAmount - e.amountPaid), 0)', 'amount')
      .andWhere('e.farmId = :farmId', { farmId })
      .andWhere('e.voidedAt IS NULL')
      .getRawOne<{ amount: string }>();
    return round2(num(row?.amount));
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Flock economics
  // ───────────────────────────────────────────────────────────────────────────

  /** Which flocks made money. Costs and sales with no flock tag are reported separately. */
  async getFlockLeaderboard(farmId: string, fromQ?: string, toQ?: string) {
    const range = resolveRange(fromQ, toQ);
    const [revRows, costRows] = await Promise.all([
      this.revenueQb(farmId, range.from, range.to)
        .select('r.relatedFlockId', 'flockId')
        .addSelect('SUM(r.totalAmount)', 'amount')
        .groupBy('r.relatedFlockId')
        .getRawMany<{ flockId: string | null; amount: string }>(),
      this.costQb(farmId, range.from, range.to)
        .select('c.relatedFlockId', 'flockId')
        .addSelect('c.category', 'category')
        .addSelect('SUM(c.totalAmount)', 'amount')
        .groupBy('c.relatedFlockId')
        .addGroupBy('c.category')
        .getRawMany<{
          flockId: string | null;
          category: CostCategory;
          amount: string;
        }>(),
    ]);

    const flocks = new Map<string, { revenue: number; costs: number }>();
    let unattributedRevenue = 0;
    let unattributedCosts = 0;
    let directTotal = 0;
    let directAttributed = 0;

    for (const r of revRows) {
      const amount = num(r.amount);
      if (!r.flockId) unattributedRevenue += amount;
      else
        flocks.set(r.flockId, {
          revenue: (flocks.get(r.flockId)?.revenue ?? 0) + amount,
          costs: flocks.get(r.flockId)?.costs ?? 0,
        });
    }
    for (const c of costRows) {
      const amount = num(c.amount);
      const isDirect = DIRECT_COST_CATEGORIES.has(c.category);
      if (isDirect) directTotal += amount;
      if (!c.flockId) {
        unattributedCosts += amount;
      } else {
        if (isDirect) directAttributed += amount;
        flocks.set(c.flockId, {
          revenue: flocks.get(c.flockId)?.revenue ?? 0,
          costs: (flocks.get(c.flockId)?.costs ?? 0) + amount,
        });
      }
    }

    const items = [...flocks.entries()]
      .map(([flockId, v]) => {
        const profit = round2(v.revenue - v.costs);
        return {
          flockId,
          revenue: round2(v.revenue),
          costs: round2(v.costs),
          profit,
          margin: pct(profit, v.revenue),
        };
      })
      .sort((a, b) => b.profit - a.profit);

    return {
      basis: 'accrual',
      period: range,
      flocks: items,
      unattributed: {
        revenue: round2(unattributedRevenue),
        costs: round2(unattributedCosts),
      },
      directCostAttributionCoverage: pct(directAttributed, directTotal),
      notes: [
        'Flock profit counts only revenue and costs tagged to that flock. Shared overhead (wages, utilities) is not allocated.',
        'A low attribution coverage means flock profits are overstated: untagged direct costs belong to some flock.',
      ],
    };
  }

  /**
   * One flock's economics. With no dates it is lifetime (cycle to date) and
   * includes production figures from approved flock records. With dates it is
   * that range only, from Finance data alone.
   */
  async getFlockReport(
    farmId: string,
    flockId: string,
    fromQ?: string,
    toQ?: string,
  ) {
    await this.flocks.assertFlockInFarm(flockId, farmId);
    const lifetime = !fromQ && !toQ;
    const range = lifetime ? null : resolveRange(fromQ, toQ);

    const revBase = () =>
      this.revenueQb(farmId, range?.from, range?.to).andWhere(
        'r.relatedFlockId = :flockId',
        { flockId },
      );
    const costBase = () =>
      this.costQb(farmId, range?.from, range?.to).andWhere(
        'c.relatedFlockId = :flockId',
        { flockId },
      );

    const [revRows, costRows, eggRow, feedRow] = await Promise.all([
      revBase()
        .select('r.category', 'category')
        .addSelect('SUM(r.totalAmount)', 'amount')
        .addSelect('COUNT(*)', 'entries')
        .groupBy('r.category')
        .getRawMany<RawCategory>(),
      costBase()
        .select('c.category', 'category')
        .addSelect('SUM(c.totalAmount)', 'amount')
        .addSelect('COUNT(*)', 'entries')
        .groupBy('c.category')
        .getRawMany<RawCategory>(),
      revBase()
        .andWhere('r.category = :eggs', { eggs: RevenueCategory.EGGS })
        .select(
          `COALESCE(SUM(CASE WHEN r.unit = 'tray' THEN r.quantity WHEN r.unit = 'egg' THEN r.quantity / ${EGGS_PER_TRAY}.0 ELSE 0 END), 0)`,
          'trays',
        )
        .addSelect(
          `COALESCE(SUM(CASE WHEN r.unit IN ('tray', 'egg') THEN r.totalAmount ELSE 0 END), 0)`,
          'revenueWithUnits',
        )
        .getRawOne<{ trays: string; revenueWithUnits: string }>(),
      costBase()
        .andWhere('c.category = :feed', { feed: CostCategory.FEED })
        .andWhere('c.entryType = :usage', { usage: CostEntryType.STOCK_USAGE })
        .select(
          `COALESCE(SUM(CASE WHEN c.unit = 'kg' THEN c.quantity ELSE 0 END), 0)`,
          'kg',
        )
        .getRawOne<{ kg: string }>(),
    ]);

    const revenueByCategory = revRows
      .map((r) => ({
        category: r.category,
        amount: round2(num(r.amount)),
        entries: parseInt(r.entries, 10),
      }))
      .sort((a, b) => b.amount - a.amount);
    const costsByCategory = costRows
      .map((r) => ({
        category: r.category,
        amount: round2(num(r.amount)),
        entries: parseInt(r.entries, 10),
      }))
      .sort((a, b) => b.amount - a.amount);
    const revenue = sum(revenueByCategory.map((r) => r.amount));
    const costs = sum(costsByCategory.map((c) => c.amount));
    const feedCost =
      costsByCategory.find((c) => c.category === CostCategory.FEED)?.amount ??
      0;
    const profit = round2(revenue - costs);

    const traysSold = round1(num(eggRow?.trays));
    const eggRevenueWithUnits = num(eggRow?.revenueWithUnits);
    const warnings: string[] = [];
    if (costs === 0)
      warnings.push(
        'No costs are tagged to this flock yet, so profit is overstated.',
      );
    if (revenue === 0) warnings.push('No revenue is tagged to this flock yet.');

    let production: Record<string, number | null> | null = null;
    if (lifetime) {
      const p = await this.flocks.getProduction(flockId, farmId);
      const traysProduced = round1(p.eggsProduced / EGGS_PER_TRAY);
      const feedKgCosted = round1(num(feedRow?.kg));
      const salesCoverage = pct(traysSold, traysProduced);
      const feedCostingCoverage = pct(feedKgCosted, p.feedKgRecorded);
      production = {
        eggsProduced: p.eggsProduced,
        traysProduced,
        feedKgRecorded: round1(p.feedKgRecorded),
        feedKgCosted,
        approvedRecordCount: p.approvedRecordCount,
        costPerTrayProduced:
          traysProduced > 0 ? round2(costs / traysProduced) : null,
        feedCostPerTrayProduced:
          traysProduced > 0 ? round2(feedCost / traysProduced) : null,
        salesCoverage,
        feedCostingCoverage,
      };
      if (salesCoverage !== null && salesCoverage < 80) {
        warnings.push(
          `Only ${salesCoverage}% of trays produced have a recorded sale. Revenue may be missing, or eggs were lost or used at home.`,
        );
      }
      if (feedCostingCoverage !== null && feedCostingCoverage < 80) {
        warnings.push(
          `Only ${feedCostingCoverage}% of feed recorded in daily records is costed through inventory, so feed cost (and profit) is likely overstated or understated.`,
        );
      }
    }

    return {
      basis: 'accrual',
      flockId,
      scope: lifetime ? 'lifetime' : 'range',
      period: range,
      revenue: { total: revenue, byCategory: revenueByCategory },
      costs: { total: costs, byCategory: costsByCategory },
      profit,
      margin: pct(profit, revenue),
      unitEconomics: {
        eggs: {
          traysSold,
          avgPricePerTray:
            traysSold > 0 ? round2(eggRevenueWithUnits / traysSold) : null,
          costPerTraySold: traysSold > 0 ? round2(costs / traysSold) : null,
          feedCostPerTraySold:
            traysSold > 0 ? round2(feedCost / traysSold) : null,
        },
        production,
      },
      dataQuality: { warnings },
      notes: [
        'Only revenue and costs tagged to this flock are included. Shared overhead is not allocated.',
        lifetime
          ? 'Lifetime view: production figures come from approved daily records.'
          : 'Date-range view uses Finance data only; production figures are lifetime and not shown here.',
      ],
    };
  }

  /**
   * Time-series of revenue, costs and cash movements, bucketed by day/week/month.
   * Profit figures are ACCRUAL (revenue + P&L costs by entryDate).
   * Cash figures are PAYMENT-based (by paidDate).
   * Two separate queries stitched together by period key.
   */
  async getTrend(
    farmId: string,
    fromQ?: string,
    toQ?: string,
    granularity: 'day' | 'week' | 'month' = 'month',
  ) {
    const range = resolveRange(fromQ, toQ);
    const trunc =
      granularity === 'day' ? 'day' : granularity === 'week' ? 'week' : 'month';

    const [revRows, costRows, cashRows] = await Promise.all([
      // Accrual revenue by period
      this.revenueQb(farmId, range.from, range.to)
        .select(
          `to_char(date_trunc('${trunc}', r."entryDate"), 'YYYY-MM-DD')`,
          'period',
        )
        .addSelect('SUM(r."totalAmount")', 'amount')
        .groupBy(`date_trunc('${trunc}', r."entryDate")`)
        .orderBy(`date_trunc('${trunc}', r."entryDate")`, 'ASC')
        .getRawMany<{ period: string; amount: string }>(),

      // Accrual P&L costs by period (EXPENSE + STOCK_USAGE only)
      this.costQb(farmId, range.from, range.to)
        .select(
          `to_char(date_trunc('${trunc}', c."entryDate"), 'YYYY-MM-DD')`,
          'period',
        )
        .addSelect('SUM(c."totalAmount")', 'amount')
        .groupBy(`date_trunc('${trunc}', c."entryDate")`)
        .orderBy(`date_trunc('${trunc}', c."entryDate")`, 'ASC')
        .getRawMany<{ period: string; amount: string }>(),

      // Cash flow by payment paidDate
      this.db
        .getRepository(FinancePayment)
        .createQueryBuilder('p')
        .select(
          `to_char(date_trunc('${trunc}', p."paidDate"), 'YYYY-MM-DD')`,
          'period',
        )
        .addSelect('p.direction', 'direction')
        .addSelect('SUM(p.amount)', 'amount')
        .where('p.farmId = :farmId', { farmId })
        .andWhere('p.voidedAt IS NULL')
        .andWhere('p.paidDate BETWEEN :from AND :to', range)
        .groupBy(`date_trunc('${trunc}', p."paidDate")`)
        .addGroupBy('p.direction')
        .orderBy(`date_trunc('${trunc}', p."paidDate")`, 'ASC')
        .getRawMany<{ period: string; direction: string; amount: string }>(),
    ]);

    // Union of all period keys
    const keys = new Set<string>();
    revRows.forEach((r) => keys.add(r.period));
    costRows.forEach((r) => keys.add(r.period));
    cashRows.forEach((r) => keys.add(r.period));
    const periods = Array.from(keys).sort();

    const revMap = new Map(revRows.map((r) => [r.period, num(r.amount)]));
    const costMap = new Map(costRows.map((r) => [r.period, num(r.amount)]));
    const cashInMap = new Map<string, number>();
    const cashOutMap = new Map<string, number>();
    cashRows.forEach((r) => {
      if (r.direction === PaymentDirection.IN) {
        cashInMap.set(r.period, (cashInMap.get(r.period) ?? 0) + num(r.amount));
      } else {
        cashOutMap.set(
          r.period,
          (cashOutMap.get(r.period) ?? 0) + num(r.amount),
        );
      }
    });

    return {
      basis: 'mixed' as const,
      note: 'Revenue and costs are accrual (by entry date). Cash in/out are by payment date.',
      currency: 'KES' as const,
      period: range,
      granularity,
      points: periods.map((p) => {
        const revenue = round2(revMap.get(p) ?? 0);
        const costs = round2(costMap.get(p) ?? 0);
        return {
          period: p,
          revenue,
          costs,
          operatingProfit: round2(revenue - costs),
          cashIn: round2(cashInMap.get(p) ?? 0),
          cashOut: round2(cashOutMap.get(p) ?? 0),
          netCash: round2((cashInMap.get(p) ?? 0) - (cashOutMap.get(p) ?? 0)),
        };
      }),
      totals: {
        revenue: round2([...revMap.values()].reduce((a, b) => a + b, 0)),
        costs: round2([...costMap.values()].reduce((a, b) => a + b, 0)),
        cashIn: round2([...cashInMap.values()].reduce((a, b) => a + b, 0)),
        cashOut: round2([...cashOutMap.values()].reduce((a, b) => a + b, 0)),
      },
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // What is owed (aging)
  // ───────────────────────────────────────────────────────────────────────────

  async getReceivables(farmId: string, limit = 200): Promise<AgingReport> {
    return this.aging(farmId, 'revenue', limit);
  }

  async getPayables(farmId: string, limit = 200): Promise<AgingReport> {
    return this.aging(farmId, 'cost', limit);
  }

  /** Open items (payables exclude non-cash stock usage). Due date falls back to the entry date. */
  async openItems(
    farmId: string,
    kind: 'cost' | 'revenue',
    asOf = todayISO(),
  ): Promise<{ items: AgingItem[]; truncated: boolean }> {
    const cap = 2000;
    const qb =
      kind === 'cost'
        ? this.db
            .getRepository(CostEntry)
            .createQueryBuilder('e')
            .andWhere('e.entryType IN (:...types)', {
              types: [CostEntryType.EXPENSE, CostEntryType.STOCK_PURCHASE],
            })
        : this.db.getRepository(RevenueEntry).createQueryBuilder('e');
    const rows = await qb
      .andWhere('e.farmId = :farmId', { farmId })
      .andWhere('e.voidedAt IS NULL')
      .andWhere('e.totalAmount > e.amountPaid')
      .orderBy('e.entryDate', 'ASC')
      .take(cap + 1)
      .getMany();

    const items = rows.slice(0, cap).map((e): AgingItem => {
      const dueDate = e.dueDate ?? e.entryDate;
      const daysOverdue = daysBetweenISO(dueDate, asOf);
      const bucket: AgingItem['bucket'] =
        daysOverdue <= 0
          ? 'not_due'
          : daysOverdue <= 30
            ? 'days_1_30'
            : daysOverdue <= 60
              ? 'days_31_60'
              : 'days_61_plus';
      return {
        id: e.id,
        counterparty: e.counterparty,
        documentNumber: e.documentNumber,
        category: e.category,
        entryDate: e.entryDate,
        dueDate,
        total: e.totalAmount,
        paid: e.amountPaid,
        outstanding: round2(e.totalAmount - e.amountPaid),
        daysOverdue,
        bucket,
        relatedFlockId: e.relatedFlockId,
      };
    });
    return { items, truncated: rows.length > cap };
  }

  private async aging(
    farmId: string,
    kind: 'cost' | 'revenue',
    limit: number,
  ): Promise<AgingReport> {
    const asOf = todayISO();
    const { items, truncated } = await this.openItems(farmId, kind, asOf);
    const buckets = { notDue: 0, days1to30: 0, days31to60: 0, days61plus: 0 };
    const parties = new Map<string, { outstanding: number; oldest: number }>();
    for (const i of items) {
      if (i.bucket === 'not_due') buckets.notDue += i.outstanding;
      else if (i.bucket === 'days_1_30') buckets.days1to30 += i.outstanding;
      else if (i.bucket === 'days_31_60') buckets.days31to60 += i.outstanding;
      else buckets.days61plus += i.outstanding;
      const key = i.counterparty ?? 'Unspecified';
      const cur = parties.get(key) ?? { outstanding: 0, oldest: -Infinity };
      parties.set(key, {
        outstanding: cur.outstanding + i.outstanding,
        oldest: Math.max(cur.oldest, i.daysOverdue),
      });
    }
    return {
      asOf,
      totalOutstanding: sum(items.map((i) => i.outstanding)),
      buckets: {
        notDue: round2(buckets.notDue),
        days1to30: round2(buckets.days1to30),
        days31to60: round2(buckets.days31to60),
        days61plus: round2(buckets.days61plus),
      },
      byCounterparty: [...parties.entries()]
        .map(([counterparty, v]) => ({
          counterparty,
          outstanding: round2(v.outstanding),
          oldestDaysOverdue: Math.max(0, v.oldest),
        }))
        .sort((a, b) => b.outstanding - a.outstanding),
      items: [...items]
        .sort((a, b) => b.daysOverdue - a.daysOverdue)
        .slice(0, limit),
      truncated,
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Cash position and outlook
  // ───────────────────────────────────────────────────────────────────────────

  async getCashPosition(farmId: string) {
    const settings = await this.db.findOne(FinanceSettings, {
      where: { farmId },
    });
    if (!settings?.openingBalanceDate) {
      return {
        configured: false as const,
        message:
          'Set the opening cash balance and date (PUT settings) to enable the cash position.',
      };
    }
    const rows = await this.db
      .getRepository(FinancePayment)
      .createQueryBuilder('p')
      .select('p.direction', 'direction')
      .addSelect('p.method', 'method')
      .addSelect('SUM(p.amount)', 'amount')
      .where('p.farmId = :farmId', { farmId })
      .andWhere('p.voidedAt IS NULL')
      .andWhere('p.paidDate >= :since', { since: settings.openingBalanceDate })
      .groupBy('p.direction')
      .addGroupBy('p.method')
      .getRawMany<{
        direction: PaymentDirection;
        method: PaymentMethod;
        amount: string;
      }>();

    let cashIn = 0;
    let cashOut = 0;
    const byMethod: Record<string, number> = {};
    for (const r of rows) {
      const amount = num(r.amount);
      if (r.direction === PaymentDirection.IN) cashIn += amount;
      else cashOut += amount;
      byMethod[r.method] = round2(
        (byMethod[r.method] ?? 0) +
          (r.direction === PaymentDirection.IN ? amount : -amount),
      );
    }
    return {
      configured: true as const,
      asOf: todayISO(),
      openingCashBalance: settings.openingCashBalance,
      openingBalanceDate: settings.openingBalanceDate,
      cashIn: round2(cashIn),
      cashOut: round2(cashOut),
      currentBalance: round2(settings.openingCashBalance + cashIn - cashOut),
      netMovementByMethod: byMethod,
      note: 'Only as accurate as the payments recorded since the opening date.',
    };
  }

  /**
   * What is committed over the next N days. It only knows about bills and
   * sales already entered: future feed purchases, wages and other spending
   * that has not been entered are NOT included, so treat it as a floor on
   * what will go out.
   */
  async getCashOutlook(farmId: string, days = 30) {
    const asOf = todayISO();
    const horizon = addDaysISO(asOf, days);
    const [position, payables, receivables] = await Promise.all([
      this.getCashPosition(farmId),
      this.openItems(farmId, 'cost', asOf),
      this.openItems(farmId, 'revenue', asOf),
    ]);

    const split = (items: AgingItem[]) => ({
      overdue: sum(
        items.filter((i) => i.dueDate < asOf).map((i) => i.outstanding),
      ),
      dueWithin: sum(
        items
          .filter((i) => i.dueDate >= asOf && i.dueDate <= horizon)
          .map((i) => i.outstanding),
      ),
      later: sum(
        items.filter((i) => i.dueDate > horizon).map((i) => i.outstanding),
      ),
    });
    const pay = split(payables.items);
    const rec = split(receivables.items);
    const committedOut = round2(pay.overdue + pay.dueWithin);
    const balance = position.configured ? position.currentBalance : null;

    return {
      asOf,
      horizon,
      days,
      cashBalance: balance,
      payables: pay,
      receivables: rec,
      projectedBalance:
        balance === null
          ? null
          : {
              conservative: round2(balance - committedOut), // no receivables collected
              expected: round2(balance - committedOut + rec.dueWithin), // receivables due in the window paid on time
              optimistic: round2(
                balance - committedOut + rec.dueWithin + rec.overdue,
              ), // overdue receivables also collected
            },
      largestPayables: [...payables.items]
        .filter((i) => i.dueDate <= horizon)
        .sort((a, b) => b.outstanding - a.outstanding)
        .slice(0, 5),
      limitations: [
        'Includes only bills and sales already recorded. Future feed purchases, wages and other unrecorded spending are not included.',
        balance === null
          ? 'Cash balance is not configured, so no projected balance is shown.'
          : 'Balance is only as accurate as recorded payments.',
      ],
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Budget vs actual
  // ───────────────────────────────────────────────────────────────────────────

  async getBudgetVsActual(farmId: string, period: string) {
    assertPeriod(period);
    const { from, to } = periodRange(period);
    const today = todayISO();
    const isCurrent = monthOf(today) === period;
    const daysInMonth = daysBetweenISO(from, to) + 1;
    const elapsed = isCurrent
      ? daysBetweenISO(from, today) + 1
      : today > to
        ? daysInMonth
        : 0;
    const remaining = Math.max(0, daysInMonth - elapsed);

    const [lines, actualRows, recentRows] = await Promise.all([
      this.db.find(BudgetLine, { where: { farmId, period } }),
      this.costQb(farmId, from, to)
        .select('c.category', 'category')
        .addSelect('SUM(c.totalAmount)', 'amount')
        .groupBy('c.category')
        .getRawMany<{ category: CostCategory; amount: string }>(),
      isCurrent
        ? this.costQb(
            farmId,
            addDaysISO(today, -6) < from ? from : addDaysISO(today, -6),
            today,
          )
            .select('c.category', 'category')
            .addSelect('SUM(c.totalAmount)', 'amount')
            .groupBy('c.category')
            .getRawMany<{ category: CostCategory; amount: string }>()
        : Promise.resolve(
            [] as Array<{ category: CostCategory; amount: string }>,
          ),
    ]);

    const spent = new Map(
      actualRows.map((r) => [r.category, round2(num(r.amount))]),
    );
    const recent = new Map(recentRows.map((r) => [r.category, num(r.amount)]));
    const windowDays = Math.min(7, Math.max(1, elapsed));

    const budgeted = lines
      .map((l) => {
        const s = spent.get(l.category) ?? 0;
        // Projection only for the current month, after a week of data, and never for lumpy categories.
        const canProject =
          isCurrent && elapsed >= 7 && !LUMPY_COST_CATEGORIES.has(l.category);
        const projected = canProject
          ? round2(s + ((recent.get(l.category) ?? 0) / windowDays) * remaining)
          : null;
        const status =
          s > l.amount
            ? 'over'
            : projected !== null && projected > l.amount
              ? 'watch'
              : 'on_track';
        return {
          category: l.category,
          budget: l.amount,
          spent: s,
          remaining: round2(l.amount - s),
          percentUsed: pct(s, l.amount),
          projectedMonthEnd: projected,
          status,
        };
      })
      .sort((a, b) => (b.percentUsed ?? 0) - (a.percentUsed ?? 0));

    const budgetedCategories = new Set(lines.map((l) => l.category));
    return {
      period,
      from,
      to,
      daysElapsed: elapsed,
      lines: budgeted,
      unbudgeted: [...spent.entries()]
        .filter(([category]) => !budgetedCategories.has(category))
        .map(([category, amount]) => ({ category, spent: amount }))
        .sort((a, b) => b.spent - a.spent),
      totals: {
        budget: sum(lines.map((l) => l.amount)),
        spent: sum([...spent.values()]),
      },
      notes: [
        'Spent is the accrual cost for the month (stock counted when used), the same figure as the P&L.',
        'Month-end projections need 7+ days of data and exclude one-off categories such as day-old chicks.',
      ],
    };
  }
}