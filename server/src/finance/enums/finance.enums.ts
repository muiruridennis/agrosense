/**
 * EXPENSE         manual cost (wages, vet visit, chicks...). In P&L when incurred; payable until paid.
 * STOCK_PURCHASE  inventory bought (feed, drugs...). NOT in P&L; payable until paid.
 * STOCK_USAGE     inventory consumed or written off. In P&L at lot cost; never paid (non-cash).
 *
 * This is how "feed is an expense when fed, not when bought" works without
 * double counting: the purchase is cash/payable, the usage is the expense.
 */
export enum CostEntryType {
  EXPENSE = 'expense',
  STOCK_PURCHASE = 'stock_purchase',
  STOCK_USAGE = 'stock_usage',
}

/** Where an entry came from. Non-manual entries are changed at their source, not here. */
export enum EntrySource {
  MANUAL = 'manual',
  INVENTORY_PURCHASE = 'inventory_purchase',
  INVENTORY_CONSUMPTION = 'inventory_consumption',
  INVENTORY_WRITE_OFF = 'inventory_write_off',
  SALES_MODULE = 'sales_module', // reserved for the future sales module
}

export enum PaymentMethod {
  CASH = 'cash',
  MPESA = 'mpesa',
  BANK = 'bank',
  OTHER = 'other',
}

/** OUT = we paid a supplier (cost entry). IN = a customer paid us (revenue entry). */
export enum PaymentDirection {
  IN = 'in',
  OUT = 'out',
}

export enum FinanceUnit {
  TRAY = 'tray', // 30 eggs
  EGG = 'egg',
  BIRD = 'bird',
  KG = 'kg',
  LITRE = 'litre',
  BAG = 'bag',
  UNIT = 'unit',
  DOSE = 'dose',
  DAY = 'day',
  MONTH = 'month',
}

export enum PaymentStatus {
  UNPAID = 'unpaid',
  PARTIAL = 'partial',
  PAID = 'paid',
}

export enum InsightSeverity {
  INFO = 'info',
  WATCH = 'watch',
  WARNING = 'warning',
  CRITICAL = 'critical',
}

export enum InsightConfidence {
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
}

export const EGGS_PER_TRAY = 30;