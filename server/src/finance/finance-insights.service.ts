import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

import { FinanceReportsService } from './finance-reports.service';
import { CostEntry, RevenueEntry } from './entities';
import {
  CostCategory,
  LUMPY_COST_CATEGORIES,
} from './enums/cost-category.enum';
import {
  CostEntryType,
  InsightConfidence,
  InsightSeverity,
} from './enums/finance.enums';
import {
  addDaysISO,
  daysBetweenISO,
  median,
  monthOf,
  pct,
  pctChange,
  round1,
  round2,
  todayISO,
} from './utils/finance.utils';

export interface FinanceInsight {
  code: string;
  severity: InsightSeverity;
  confidence: InsightConfidence;
  title: string;
  summary: string;
  /** Verified numbers straight from the ledger. */
  facts: Record<string, unknown>;
  /** What the facts were compared against. */
  baseline: Record<string, unknown> | null;
  /** The entries or categories that explain the change. */
  contributors: Array<Record<string, unknown>>;
  /** Hypotheses, NOT facts. The data cannot confirm these. */
  possibleCauses: string[];
  suggestedActions: string[];
  /** What is missing and how it limits the conclusion. */
  limitations: string[];
}

interface Win {
  i: number;
  start: string;
  end: string;
}

const SEVERITY_ORDER: Record<InsightSeverity, number> = {
  [InsightSeverity.CRITICAL]: 4,
  [InsightSeverity.WARNING]: 3,
  [InsightSeverity.WATCH]: 2,
  [InsightSeverity.INFO]: 1,
};

const CAUSES: Partial<Record<CostCategory, string[]>> = {
  [CostCategory.FEED]: [
    'More or larger flocks eating than in earlier months',
    'A higher feed price per kg',
    'Feed wastage or spillage',
    'Consumption recorded late, so several days landed in this window',
  ],
  [CostCategory.MEDICATION]: [
    'A disease challenge or treatment course',
    'A more expensive product was used',
    'Several flocks treated in the same period',
  ],
  [CostCategory.VACCINE]: [
    'A vaccination programme fell inside this window',
    'A new flock was vaccinated',
  ],
  [CostCategory.LABOR]: [
    'New workers, overtime or a wage change',
    'Back pay recorded in this window',
  ],
  [CostCategory.UTILITIES]: [
    'A higher tariff or a faulty meter/leak',
    'More heating or lighting for young chicks',
  ],
  [CostCategory.FUEL]: [
    'A new brooding cycle started',
    'A price increase for gas or charcoal',
  ],
};
const DEFAULT_CAUSES = [
  'A larger-than-usual purchase',
  'A cost from an earlier period recorded late',
];

/**
 * Rule-based insights computed on read. No tables, no jobs, no AI: each rule
 * states its evidence and stays silent when its data requirement is not met.
 * Facts, comparisons and hypotheses are kept in separate fields.
 */
@Injectable()
export class FinanceInsightsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly reports: FinanceReportsService,
  ) {}

  private get db(): EntityManager {
    return this.dataSource.manager;
  }

  async getInsights(farmId: string) {
    const today = todayISO();
    const first = await this.firstEntryDate(farmId);
    const historyDays = first ? daysBetweenISO(first, today) + 1 : 0;
    const wins: Win[] = [0, 1, 2, 3].map((i) => {
      const end = addDaysISO(today, -30 * i);
      return { i, start: addDaysISO(end, -29), end };
    });
    const validBaseline = (w: Win) => !!first && w.start >= first;

    const [costWindows, revWindows] = await Promise.all([
      this.costByCategoryWindows(farmId, wins),
      this.revenueWindows(farmId, wins),
    ]);

    const results = await Promise.all([
      this.expenseSpikes(farmId, wins, costWindows, validBaseline),
      this.feedPriceChange(farmId, today),
      this.receivablesOverdue(farmId),
      this.payablesPressure(farmId, today),
      this.budgetOverrun(farmId),
      this.marginDeterioration(wins, costWindows, revWindows, validBaseline),
      this.cashPressure(farmId, today),
      this.possibleDuplicates(farmId, addDaysISO(today, -29)),
    ]);
    const insights = results
      .flat()
      .sort((a, b) => SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity]);

    const notes: string[] = [];
    if (historyDays < 60) {
      notes.push(
        'Less than two months of history: spending-spike and margin rules need more data before they can run.',
      );
    }
    return {
      generatedAt: new Date().toISOString(),
      asOf: today,
      historyDays,
      insights,
      notes,
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Data helpers
  // ───────────────────────────────────────────────────────────────────────────

  private async firstEntryDate(farmId: string): Promise<string | null> {
    const [c, r] = await Promise.all([
      this.db.query(
        `SELECT to_char(MIN("entryDate"), 'YYYY-MM-DD') AS d FROM cost_entries WHERE "farmId" = $1 AND "voidedAt" IS NULL`,
        [farmId],
      ),
      this.db.query(
        `SELECT to_char(MIN("entryDate"), 'YYYY-MM-DD') AS d FROM revenue_entries WHERE "farmId" = $1 AND "voidedAt" IS NULL`,
        [farmId],
      ),
    ]);
    const dates = [c[0]?.d, r[0]?.d].filter(Boolean) as string[];
    return dates.length ? dates.sort()[0] : null;
  }

  /** P&L costs per category, one number per 30-day window. */
  private async costByCategoryWindows(
    farmId: string,
    wins: Win[],
  ): Promise<Map<CostCategory, number[]>> {
    const qb = this.db
      .getRepository(CostEntry)
      .createQueryBuilder('c')
      .select('c.category', 'category')
      .where('c.farmId = :farmId', { farmId })
      .andWhere('c.voidedAt IS NULL')
      .andWhere('c.entryType IN (:...types)', {
        types: [CostEntryType.EXPENSE, CostEntryType.STOCK_USAGE],
      })
      .andWhere('c.entryDate BETWEEN :from AND :to', {
        from: wins[wins.length - 1].start,
        to: wins[0].end,
      })
      .groupBy('c.category');
    for (const w of wins) {
      qb.addSelect(
        `COALESCE(SUM(CASE WHEN c.entryDate BETWEEN :s${w.i} AND :e${w.i} THEN c.totalAmount ELSE 0 END), 0)`,
        `w${w.i}`,
      );
      qb.setParameter(`s${w.i}`, w.start).setParameter(`e${w.i}`, w.end);
    }
    const rows = await qb.getRawMany<Record<string, string>>();
    return new Map(
      rows.map((r) => [
        r.category as CostCategory,
        wins.map((w) => parseFloat(r[`w${w.i}`]) || 0),
      ]),
    );
  }

  private async revenueWindows(farmId: string, wins: Win[]): Promise<number[]> {
    const qb = this.db
      .getRepository(RevenueEntry)
      .createQueryBuilder('r')
      .select('COUNT(*)', 'entries')
      .where('r.farmId = :farmId', { farmId })
      .andWhere('r.voidedAt IS NULL')
      .andWhere('r.entryDate BETWEEN :from AND :to', {
        from: wins[wins.length - 1].start,
        to: wins[0].end,
      });
    for (const w of wins) {
      qb.addSelect(
        `COALESCE(SUM(CASE WHEN r.entryDate BETWEEN :s${w.i} AND :e${w.i} THEN r.totalAmount ELSE 0 END), 0)`,
        `w${w.i}`,
      );
      qb.setParameter(`s${w.i}`, w.start).setParameter(`e${w.i}`, w.end);
    }
    const row = await qb.getRawOne<Record<string, string>>();
    return wins.map((w) => parseFloat(row?.[`w${w.i}`] ?? '0') || 0);
  }

  private cap(
    severity: InsightSeverity,
    confidence: InsightConfidence,
  ): InsightSeverity {
    // Low confidence never raises more than a "watch".
    return confidence === InsightConfidence.LOW &&
      SEVERITY_ORDER[severity] > SEVERITY_ORDER[InsightSeverity.WATCH]
      ? InsightSeverity.WATCH
      : severity;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Rules
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * Needs: 2+ full prior 30-day windows after the farm's first entry.
   * Compares the last 30 days with the median of up to 3 prior windows.
   * Flags: up 30%+ and at least KES 5,000 or 3% of average monthly spend.
   * Skips one-off categories (day-old chicks).
   */
  private async expenseSpikes(
    farmId: string,
    wins: Win[],
    byCategory: Map<CostCategory, number[]>,
    isValid: (w: Win) => boolean,
  ): Promise<FinanceInsight[]> {
    const baselineWins = wins.slice(1).filter(isValid);
    if (baselineWins.length < 2) return [];

    const monthlyTotals = baselineWins.map((w) =>
      [...byCategory.values()].reduce((s, v) => s + v[w.i], 0),
    );
    const avgMonthly =
      monthlyTotals.reduce((a, b) => a + b, 0) / monthlyTotals.length;
    const minIncrease = Math.max(5000, avgMonthly * 0.03);
    const out: FinanceInsight[] = [];

    for (const [category, values] of byCategory) {
      if (LUMPY_COST_CATEGORIES.has(category)) continue;
      const current = values[0];
      const baselineValues = baselineWins.map((w) => values[w.i]);
      const base = median(baselineValues);
      if (base <= 0 || current < base * 1.3 || current - base < minIncrease)
        continue;

      const change = pctChange(current, base) as number;
      const confidence =
        baselineWins.length >= 3
          ? InsightConfidence.MEDIUM
          : InsightConfidence.LOW;
      const severity = this.cap(
        change >= 60 ? InsightSeverity.WARNING : InsightSeverity.WATCH,
        confidence,
      );

      const top = await this.db
        .getRepository(CostEntry)
        .createQueryBuilder('c')
        .where(
          'c.farmId = :farmId AND c.category = :category AND c.voidedAt IS NULL',
          { farmId, category },
        )
        .andWhere('c.entryType IN (:...types)', {
          types: [CostEntryType.EXPENSE, CostEntryType.STOCK_USAGE],
        })
        .andWhere('c.entryDate BETWEEN :s AND :e', {
          s: wins[0].start,
          e: wins[0].end,
        })
        .orderBy('c.totalAmount', 'DESC')
        .take(3)
        .getMany();

      out.push({
        code: 'EXPENSE_SPIKE',
        severity,
        confidence,
        title: `${category.replace(/_/g, ' ')} costs are up ${change}%`,
        summary: `KES ${round2(current)} in the last 30 days against a usual KES ${round2(base)}.`,
        facts: {
          category,
          last30Days: round2(current),
          increase: round2(current - base),
          changePercent: change,
        },
        baseline: {
          method: 'median of prior 30-day windows',
          windows: baselineWins.length,
          values: baselineValues.map(round2),
          median: round2(base),
        },
        contributors: top.map((e) => ({
          entryId: e.id,
          date: e.entryDate,
          description: e.description,
          amount: e.totalAmount,
          counterparty: e.counterparty,
          source: e.sourceType,
        })),
        possibleCauses: CAUSES[category] ?? DEFAULT_CAUSES,
        suggestedActions: [
          'Open the largest entries listed and confirm they are correct and belong to this period.',
          'Check whether flock size or number of flocks changed in the same period.',
        ],
        limitations: [
          'Bird numbers are not available to Finance, so a rise caused by more birds cannot be separated from a rise in cost per bird.',
          baselineWins.length < 3
            ? 'Only two prior windows exist, so confidence is low.'
            : 'Seasonality is not modelled.',
        ],
      });
    }
    return out;
  }

  /**
   * Needs: per inventory item, 1+ feed purchase in the last 30 days and 2+ in
   * the 90 days before. Weighted price per unit, recent against prior.
   * Flags 7%+ (watch) and 12%+ (warning).
   */
  private async feedPriceChange(
    farmId: string,
    today: string,
  ): Promise<FinanceInsight[]> {
    const recentStart = addDaysISO(today, -29);
    const rows = await this.db
      .getRepository(CostEntry)
      .createQueryBuilder('c')
      .where('c.farmId = :farmId AND c.voidedAt IS NULL', { farmId })
      .andWhere('c.entryType = :t AND c.category = :cat', {
        t: CostEntryType.STOCK_PURCHASE,
        cat: CostCategory.FEED,
      })
      .andWhere('c.relatedInventoryItemId IS NOT NULL AND c.quantity > 0')
      .andWhere('c.entryDate BETWEEN :s AND :e', {
        s: addDaysISO(today, -119),
        e: today,
      })
      .getMany();

    const byItem = new Map<string, CostEntry[]>();
    for (const r of rows) {
      const k = r.relatedInventoryItemId as string;
      byItem.set(k, [...(byItem.get(k) ?? []), r]);
    }
    const weighted = (es: CostEntry[]) =>
      es.reduce((s, e) => s + e.totalAmount, 0) /
      es.reduce((s, e) => s + (e.quantity as number), 0);

    const out: FinanceInsight[] = [];
    for (const [itemId, entries] of byItem) {
      const recent = entries.filter((e) => e.entryDate >= recentStart);
      const prior = entries.filter((e) => e.entryDate < recentStart);
      if (recent.length < 1 || prior.length < 2) continue;
      const priorPrice = weighted(prior);
      const recentPrice = weighted(recent);
      const change = pctChange(recentPrice, priorPrice) as number;
      if (change < 7) continue;

      const confidence =
        recent.length >= 2 ? InsightConfidence.MEDIUM : InsightConfidence.LOW;
      const severity = this.cap(
        change >= 12 ? InsightSeverity.WARNING : InsightSeverity.WATCH,
        confidence,
      );
      const unit = recent[0].unit ?? 'unit';
      out.push({
        code: 'FEED_PRICE_UP',
        severity,
        confidence,
        title: `Feed price per ${unit} is up ${change}%`,
        summary: `Recent purchases average KES ${round2(recentPrice)} per ${unit} against KES ${round2(priorPrice)} before.`,
        facts: {
          inventoryItemId: itemId,
          unit,
          recentPricePerUnit: round2(recentPrice),
          changePercent: change,
          recentPurchases: recent.length,
        },
        baseline: {
          window: 'previous 90 days',
          pricePerUnit: round2(priorPrice),
          purchases: prior.length,
        },
        contributors: recent.map((e) => ({
          entryId: e.id,
          date: e.entryDate,
          supplier: e.counterparty,
          pricePerUnit: e.unitPrice,
          quantity: e.quantity,
        })),
        possibleCauses: [
          'A market-wide feed price increase',
          'A change of supplier or brand',
          'A smaller pack size or delivery charge included in the price',
        ],
        suggestedActions: [
          'Compare quotes from other suppliers before the next purchase.',
          'Confirm the unit price on the invoice.',
        ],
        limitations: [
          confidence === InsightConfidence.LOW
            ? 'Based on a single recent purchase.'
            : 'Prices are compared per inventory item and unit.',
          'The effect on monthly cost depends on how much is fed, which this rule does not estimate.',
        ],
      });
    }
    return out;
  }

  /** Facts only: money owed to the farm for 30+ days. */
  private async receivablesOverdue(farmId: string): Promise<FinanceInsight[]> {
    const rep = await this.reports.getReceivables(farmId, 2000);
    const overdue30 = round2(rep.buckets.days31to60 + rep.buckets.days61plus);
    if (overdue30 <= 0) return [];
    const items = rep.items.filter((i) => i.daysOverdue > 30);
    const byBuyer = new Map<string, number>();
    for (const i of items)
      byBuyer.set(
        i.counterparty ?? 'Unspecified',
        (byBuyer.get(i.counterparty ?? 'Unspecified') ?? 0) + i.outstanding,
      );
    return [
      {
        code: 'RECEIVABLES_OVERDUE',
        severity:
          rep.buckets.days61plus > 0
            ? InsightSeverity.WARNING
            : InsightSeverity.WATCH,
        confidence: InsightConfidence.HIGH,
        title: `KES ${overdue30} owed to you is more than 30 days overdue`,
        summary: `${items.length} sale(s) are past due by over a month.`,
        facts: {
          overdueOver30Days: overdue30,
          over60Days: rep.buckets.days61plus,
          count: items.length,
          totalReceivable: rep.totalOutstanding,
        },
        baseline: null,
        contributors: [...byBuyer.entries()]
          .map(([buyer, amount]) => ({ buyer, amount: round2(amount) }))
          .sort((a, b) => b.amount - a.amount)
          .slice(0, 3),
        possibleCauses: [],
        suggestedActions: [
          'Follow up with the buyers listed.',
          'Consider stopping credit sales to buyers with long-overdue balances.',
          'If a payment was already received, record it so the balance clears.',
        ],
        limitations: [
          'A payment received but not recorded still shows as owed.',
        ],
      },
    ];
  }

  /** Facts only: bills overdue, or falling due within a week. */
  private async payablesPressure(
    farmId: string,
    today: string,
  ): Promise<FinanceInsight[]> {
    const { items } = await this.reports.openItems(farmId, 'cost', today);
    const overdue = items.filter((i) => i.dueDate < today);
    const soon = items.filter(
      (i) => i.dueDate >= today && i.dueDate <= addDaysISO(today, 7),
    );
    if (overdue.length === 0 && soon.length === 0) return [];
    const overdueTotal = round2(overdue.reduce((s, i) => s + i.outstanding, 0));
    const soonTotal = round2(soon.reduce((s, i) => s + i.outstanding, 0));
    const over30 = overdue.some((i) => i.daysOverdue > 30);
    const worst = [...overdue, ...soon]
      .sort((a, b) => b.outstanding - a.outstanding)
      .slice(0, 3);
    return [
      {
        code: 'PAYABLES_DUE',
        severity: over30
          ? InsightSeverity.WARNING
          : overdue.length
            ? InsightSeverity.WATCH
            : InsightSeverity.INFO,
        confidence: InsightConfidence.HIGH,
        title: overdue.length
          ? `KES ${overdueTotal} of your bills are overdue`
          : `KES ${soonTotal} of bills fall due within 7 days`,
        summary: `${overdue.length} overdue and ${soon.length} due within a week.`,
        facts: {
          overdueTotal,
          overdueCount: overdue.length,
          dueWithin7Days: soonTotal,
          dueWithin7DaysCount: soon.length,
        },
        baseline: null,
        contributors: worst.map((i) => ({
          entryId: i.id,
          supplier: i.counterparty,
          outstanding: i.outstanding,
          dueDate: i.dueDate,
          daysOverdue: i.daysOverdue,
        })),
        possibleCauses: [],
        suggestedActions: [
          'Pay or reschedule the largest bills first.',
          'If a bill was already paid, record the payment so it clears.',
        ],
        limitations: [
          'Stock purchases without a due date count as due on the purchase date until a payment is recorded.',
        ],
      },
    ];
  }

  private async budgetOverrun(farmId: string): Promise<FinanceInsight[]> {
    const period = monthOf(todayISO());
    const b = await this.reports.getBudgetVsActual(farmId, period);
    const flagged = b.lines.filter((l) => l.status !== 'on_track');
    if (flagged.length === 0) return [];
    const anyOver = flagged.some((l) => l.status === 'over');
    return [
      {
        code: 'BUDGET_OVERRUN',
        severity: anyOver ? InsightSeverity.WARNING : InsightSeverity.WATCH,
        confidence:
          b.daysElapsed >= 14
            ? InsightConfidence.MEDIUM
            : InsightConfidence.LOW,
        title: anyOver
          ? 'Some budgets are already exceeded this month'
          : 'Some budgets are on course to be exceeded',
        summary: flagged
          .map((l) => `${l.category}: ${l.percentUsed ?? 0}% used`)
          .join('; '),
        facts: { period, daysElapsed: b.daysElapsed },
        baseline: { source: 'budget lines for this month' },
        contributors: flagged.map((l) => ({
          category: l.category,
          budget: l.budget,
          spent: l.spent,
          projectedMonthEnd: l.projectedMonthEnd,
          status: l.status,
        })),
        possibleCauses: [],
        suggestedActions: [
          'Review the categories flagged and decide whether to cut spending or raise the budget.',
        ],
        limitations: [
          'Projections use the last 7 days of spending and need a week of data; one-off categories are not projected.',
        ],
      },
    ];
  }

  /**
   * Needs: revenue of KES 10,000+ in each of the last two 30-day windows and
   * a prior window that starts after the farm's first entry.
   * Flags an operating-margin drop of 5+ points (10+ = warning).
   */
  private async marginDeterioration(
    wins: Win[],
    byCategory: Map<CostCategory, number[]>,
    revenue: number[],
    isValid: (w: Win) => boolean,
  ): Promise<FinanceInsight[]> {
    if (!isValid(wins[1]) || revenue[0] < 10_000 || revenue[1] < 10_000)
      return [];
    const cost0 = [...byCategory.values()].reduce((s, v) => s + v[0], 0);
    const cost1 = [...byCategory.values()].reduce((s, v) => s + v[1], 0);
    const m0 = pct(revenue[0] - cost0, revenue[0]);
    const m1 = pct(revenue[1] - cost1, revenue[1]);
    if (m0 === null || m1 === null || m1 - m0 < 5) return [];

    const drop = round1(m1 - m0);
    const confidence =
      revenue[0] < 30_000 || revenue[1] < 30_000
        ? InsightConfidence.LOW
        : InsightConfidence.MEDIUM;
    const severity = this.cap(
      drop >= 10 ? InsightSeverity.WARNING : InsightSeverity.WATCH,
      confidence,
    );
    const movers = [...byCategory.entries()]
      .map(([category, v]) => ({
        category,
        change: round2(v[0] - v[1]),
        last30Days: round2(v[0]),
        previous30Days: round2(v[1]),
      }))
      .filter((m) => m.change > 0)
      .sort((a, b) => b.change - a.change)
      .slice(0, 3);
    return [
      {
        code: 'MARGIN_DOWN',
        severity,
        confidence,
        title: `Operating margin fell ${drop} points`,
        summary: `${m0}% over the last 30 days against ${m1}% in the 30 days before.`,
        facts: {
          marginLast30: m0,
          revenueLast30: round2(revenue[0]),
          costsLast30: round2(cost0),
          revenueChangePercent: pctChange(revenue[0], revenue[1]),
          costsChangePercent: pctChange(cost0, cost1),
        },
        baseline: {
          window: 'previous 30 days',
          margin: m1,
          revenue: round2(revenue[1]),
          costs: round2(cost1),
        },
        contributors: movers,
        possibleCauses: [
          'Costs rose faster than sales (see the categories listed)',
          'A lower selling price or fewer trays sold',
          'A one-off cost, such as day-old chicks, fell in this window',
        ],
        suggestedActions: [
          'Compare average price per tray and trays sold across the two periods.',
          'Check the largest cost movers for one-offs.',
        ],
        limitations: [
          'Two 30-day windows are compared, so a single large sale or purchase can move the margin.',
          'Production volume is not available to Finance, so price and volume effects are not separated.',
        ],
      },
    ];
  }

  /**
   * Needs the opening cash balance. Uses the outlook: conservative assumes no
   * receivables are collected; expected assumes those due are paid on time.
   */
  private async cashPressure(
    farmId: string,
    today: string,
  ): Promise<FinanceInsight[]> {
    const o = await this.reports.getCashOutlook(farmId, 30);
    if (o.cashBalance === null || o.projectedBalance === null) {
      return [
        {
          code: 'CASH_SETUP',
          severity: InsightSeverity.INFO,
          confidence: InsightConfidence.HIGH,
          title: 'Set your opening cash balance to enable the cash outlook',
          summary:
            'Without a starting balance, Finance cannot show cash on hand or warn about shortfalls.',
          facts: {},
          baseline: null,
          contributors: [],
          possibleCauses: [],
          suggestedActions: [
            'Enter the combined cash, M-Pesa and bank balance and its date in settings.',
          ],
          limitations: [],
        },
      ];
    }
    const { conservative, expected } = o.projectedBalance;
    if (conservative >= 0) return [];

    const { items } = await this.reports.openItems(farmId, 'cost', today);
    const dueSoon = round2(
      items
        .filter((i) => i.dueDate <= addDaysISO(today, 7))
        .reduce((s, i) => s + i.outstanding, 0),
    );
    const severity =
      expected < 0
        ? dueSoon > o.cashBalance
          ? InsightSeverity.CRITICAL
          : InsightSeverity.WARNING
        : InsightSeverity.WATCH;
    return [
      {
        code: 'CASH_PRESSURE',
        severity,
        confidence: InsightConfidence.MEDIUM,
        title:
          expected < 0
            ? 'Committed payments are likely to exceed your cash in the next 30 days'
            : 'You can only cover upcoming bills if overdue and due receivables are collected',
        summary: `Cash KES ${o.cashBalance}; bills overdue or due within 30 days KES ${round2(o.payables.overdue + o.payables.dueWithin)}.`,
        facts: {
          cashBalance: o.cashBalance,
          payablesOverdue: o.payables.overdue,
          payablesDueWithin30Days: o.payables.dueWithin,
          receivablesDueWithin30Days: o.receivables.dueWithin,
          receivablesOverdue: o.receivables.overdue,
          dueWithin7Days: dueSoon,
        },
        baseline: { projectedBalance: o.projectedBalance },
        contributors: o.largestPayables.map((i) => ({
          entryId: i.id,
          supplier: i.counterparty,
          outstanding: i.outstanding,
          dueDate: i.dueDate,
        })),
        possibleCauses: [],
        suggestedActions: [
          'Collect overdue sales first.',
          'Agree extended terms with suppliers for the largest bills.',
          'Delay non-essential purchases.',
        ],
        limitations: o.limitations,
      },
    ];
  }

  /**
   * Same supplier, category and amount within 3 days on manual expenses of
   * KES 200+. High confidence only when the invoice number is also the same.
   */
  private async possibleDuplicates(
    farmId: string,
    since: string,
  ): Promise<FinanceInsight[]> {
    const rows: Array<Record<string, string | null>> = await this.db.query(
      `SELECT a.id AS "aId", b.id AS "bId", a."counterparty", a.category::text AS category,
              a."totalAmount"::text AS amount, a."entryDate"::text AS "aDate", b."entryDate"::text AS "bDate",
              a."documentNumber" AS "aDoc", b."documentNumber" AS "bDoc"
         FROM cost_entries a
         JOIN cost_entries b
           ON a."farmId" = b."farmId" AND a.id < b.id
          AND a."counterparty" = b."counterparty" AND a.category = b.category
          AND a."totalAmount" = b."totalAmount"
          AND ABS(a."entryDate" - b."entryDate") <= 3
        WHERE a."farmId" = $1 AND a."voidedAt" IS NULL AND b."voidedAt" IS NULL
          AND a."sourceType" = 'manual' AND b."sourceType" = 'manual'
          AND a."entryType" = 'expense' AND b."entryType" = 'expense'
          AND a."totalAmount" >= 200 AND a."entryDate" >= $2
        ORDER BY a."entryDate" DESC LIMIT 10`,
      [farmId, since],
    );
    if (rows.length === 0) return [];
    const sameDoc = rows.some((r) => r.aDoc && r.aDoc === r.bDoc);
    const confidence = sameDoc ? InsightConfidence.HIGH : InsightConfidence.LOW;
    return [
      {
        code: 'POSSIBLE_DUPLICATE',
        severity: this.cap(
          sameDoc ? InsightSeverity.WARNING : InsightSeverity.WATCH,
          confidence,
        ),
        confidence,
        title: `${rows.length} pair(s) of expenses look like duplicates`,
        summary: 'Same supplier, category and amount within three days.',
        facts: { pairs: rows.length, sameInvoiceNumber: sameDoc },
        baseline: null,
        contributors: rows.map((r) => ({
          entryIds: [r.aId, r.bId],
          supplier: r.counterparty,
          category: r.category,
          amount: parseFloat(r.amount ?? '0'),
          dates: [r.aDate, r.bDate],
        })),
        possibleCauses: [
          'The same bill was entered twice',
          'Two genuine identical purchases',
        ],
        suggestedActions: [
          'Open both entries and void the duplicate if it is one.',
        ],
        limitations: [
          'Identical genuine purchases (for example, two equal deliveries) can trigger this.',
        ],
      },
    ];
  }
}
