// types/finance.ts

// ── Enums (mirror backend) ─────────────────────────────────────────────────
export enum CostCategory {
  FEED = "feed",
  DAY_OLD_CHICKS = "day_old_chicks",
  VACCINE = "vaccine",
  MEDICATION = "medication",
  SUPPLEMENT = "supplement",
  LITTER = "litter",
  FUEL = "fuel",
  PACKAGING = "packaging",
  LABOR = "labor",
  UTILITIES = "utilities",
  TRANSPORT = "transport",
  REPAIRS = "repairs",
  CLEANING = "cleaning",
  OTHER = "other",
}

export enum RevenueCategory {
  EGGS = "eggs",
  BROILERS = "broilers",
  BREEDING_STOCK = "breeding_stock",
  LIVE_BIRDS = "live_birds",
  MILK = "milk",
  CALVES = "calves",
  CULLED_ANIMALS = "culled_animals",
  MEAT = "meat",
  BREEDING_ANIMALS = "breeding_animals",
  WOOL = "wool",
  CROP = "crop",
  MAIZE = "maize",
  BEANS = "beans",
  VEGETABLES = "vegetables",
  BYPRODUCTS = "byproducts",
  MISC = "misc",
}

export enum CostEntryType {
  EXPENSE = "expense",
  STOCK_PURCHASE = "stock_purchase",
  STOCK_USAGE = "stock_usage",
}

export enum EntrySource {
  MANUAL = "manual",
  INVENTORY_PURCHASE = "inventory_purchase",
  INVENTORY_CONSUMPTION = "inventory_consumption",
  INVENTORY_WRITE_OFF = "inventory_write_off",
  SALES_MODULE = "sales_module",
}

export enum PaymentMethod {
  CASH = "cash",
  MPESA = "mpesa",
  BANK = "bank",
  OTHER = "other",
}

export enum PaymentDirection {
  IN = "in",
  OUT = "out",
}

export enum PaymentStatus {
  UNPAID = "unpaid",
  PARTIAL = "partial",
  PAID = "paid",
}

export enum FinanceUnit {
  TRAY = "tray",
  EGG = "egg",
  BIRD = "bird",
  KG = "kg",
  LITRE = "litre",
  BAG = "bag",
  UNIT = "unit",
  DOSE = "dose",
  DAY = "day",
  MONTH = "month",
}

export enum InsightSeverity {
  INFO = "info",
  WATCH = "watch",
  WARNING = "warning",
  CRITICAL = "critical",
}

export enum InsightConfidence {
  HIGH = "high",
  MEDIUM = "medium",
  LOW = "low",
}

// ── Entries ────────────────────────────────────────────────────────────────
export interface LedgerEntry {
  id: string;
  createdAt: string;
  updatedAt: string;
  farmId: string;
  description: string;
  entryDate: string;
  quantity: number | null;
  unit: FinanceUnit | null;
  unitPrice: number | null;
  totalAmount: number;
  amountPaid: number;
  dueDate: string | null;
  relatedFlockId: string | null;
  counterparty: string | null;
  documentNumber: string | null;
  sourceType: EntrySource;
  sourceId: string | null;
  clientRequestId: string | null;
  notes: string | null;
  recordedBy: string | null;
  recordedByActor?: UserReference | null;
  updatedBy: string | null;
  updatedByActor?: UserReference | null;
  voidedAt: string | null;
  voidedBy: string | null;
  voidedByActor?: UserReference | null;
  voidReason: string | null;
  // Denormalized by service
  outstanding: number;
  paymentStatus: PaymentStatus | null;
}

export interface CostEntry extends LedgerEntry {
  entryType: CostEntryType;
  category: CostCategory;
  relatedInventoryItemId: string | null;
}

export interface RevenueEntry extends LedgerEntry {
  category: RevenueCategory;
}

// ── Reports ────────────────────────────────────────────────────────────────
export interface CategoryAmount<C extends string = string> {
  category: C;
  amount: number;
  entries: number;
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
  stockPurchased: number;
}

export interface SummaryResponse extends Pnl {
  basis: "accrual";
  currency: "KES";
  period: { from: string; to: string; days: number };
  cash: { in: number; out: number; net: number };
  receivablesOutstanding: number;
  payablesOutstanding: number;
  previous:
    | (Pnl & {
        change: {
          revenuePercent: number | null;
          costsPercent: number | null;
          operatingProfitChange: number;
          operatingMarginPoints: number | null;
        };
      })
    | null;
  notes: string[];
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
  bucket: "not_due" | "days_1_30" | "days_31_60" | "days_61_plus";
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

export interface CashPositionResponse {
  configured: boolean;
  asOf?: string;
  openingCashBalance?: number;
  openingBalanceDate?: string;
  cashIn?: number;
  cashOut?: number;
  currentBalance?: number;
  netMovementByMethod?: Record<string, number>;
  message?: string;
  note?: string;
}

export interface CashOutlookResponse {
  asOf: string;
  horizon: string;
  days: number;
  cashBalance: number | null;
  payables: { overdue: number; dueWithin: number; later: number };
  receivables: { overdue: number; dueWithin: number; later: number };
  projectedBalance: {
    conservative: number;
    expected: number;
    optimistic: number;
  } | null;
  largestPayables: AgingItem[];
  limitations: string[];
}

export interface BudgetLine {
  category: CostCategory;
  budget: number;
  spent: number;
  remaining: number;
  percentUsed: number | null;
  projectedMonthEnd: number | null;
  status: "on_track" | "watch" | "over";
}

export interface BudgetVsActual {
  period: string;
  from: string;
  to: string;
  daysElapsed: number;
  lines: BudgetLine[];
  unbudgeted: Array<{ category: CostCategory; spent: number }>;
  totals: { budget: number; spent: number };
  notes: string[];
}

export interface Insight {
  code: string;
  severity: InsightSeverity;
  confidence: InsightConfidence;
  title: string;
  summary: string;
  facts: Record<string, unknown>;
  baseline: Record<string, unknown> | null;
  contributors: Array<Record<string, unknown>>;
  possibleCauses: string[];
  suggestedActions: string[];
  limitations: string[];
}

export interface InsightsResponse {
  generatedAt: string;
  asOf: string;
  historyDays: number;
  insights: Insight[];
  notes: string[];
}

export interface MetaResponse {
  costCategories: CostCategory[];
  revenueCategories: RevenueCategory[];
  units: FinanceUnit[];
  paymentMethods: PaymentMethod[];
  paymentDirections: PaymentDirection[];
  paymentStatuses: PaymentStatus[];
  costEntryTypes: CostEntryType[];
  entrySources: EntrySource[];
  eggsPerTray: number;
  currency: "KES";
}

// ── DTOs ───────────────────────────────────────────────────────────────────
export interface CreateCostInput {
  description: string;
  entryDate: string;
  category: CostCategory;
  quantity?: number;
  unit?: FinanceUnit;
  unitPrice?: number;
  totalAmount?: number;
  dueDate?: string;
  relatedFlockId?: string | null;
  counterparty?: string;
  documentNumber?: string;
  notes?: string;
  clientRequestId?: string;
  payment?: {
    method: PaymentMethod;
    amount?: number;
    paidDate?: string;
    reference?: string;
  };
}

export interface CreateRevenueInput extends Omit<CreateCostInput, "category"> {
  category: RevenueCategory;
}

// ── Trends ────────────────────────────────────────────────────────────────
export interface TrendPoint {
  period: string;
  revenue: number;
  costs: number;
  operatingProfit: number;
  cashIn: number;
  cashOut: number;
  netCash: number;
}

export interface TrendResponse {
  basis: "mixed";
  note: string;
  currency: "KES";
  period: { from: string; to: string };
  granularity: "day" | "week" | "month";
  points: TrendPoint[];
  totals: {
    revenue: number;
    costs: number;
    cashIn: number;
    cashOut: number;
  };
}

// ── Filters (query params for list endpoints) ─────────────────────────────
export interface CostFilters {
  from?: string;
  to?: string;
  category?: CostCategory;
  counterparty?: string;
  paymentStatus?: PaymentStatus;
  entryType?: CostEntryType;
  source?: EntrySource;
  includeVoided?: boolean;
  limit?: number;
  offset?: number;
}

export interface RevenueFilters {
  from?: string;
  to?: string;
  category?: RevenueCategory;
  counterparty?: string;
  paymentStatus?: PaymentStatus;
  source?: EntrySource;
  includeVoided?: boolean;
  limit?: number;
  offset?: number;
}

export interface PaymentFilters {
  from?: string;
  to?: string;
  method?: PaymentMethod;
  direction?: PaymentDirection;
  entryId?: string;
  includeVoided?: boolean;
  limit?: number;
  offset?: number;
}

export interface FinancePayment {
  id: string;
  createdAt: string;
  updatedAt: string;
  farmId: string;
  direction: PaymentDirection;
  costEntryId: string | null;
  revenueEntryId: string | null;
  amount: number;
  paidDate: string;
  method: PaymentMethod;
  reference: string | null;
  notes: string | null;
  clientRequestId: string | null;
  recordedBy: string | null;
  recordedByActor?: UserReference | null;
  voidedAt: string | null;
  voidedBy: string | null;
  voidedByActor?: UserReference | null;
  voidReason: string | null;
}

export interface VoidInput {
  reason: string;
}

export interface UserReference {
  id: string;
  name: string;
}
