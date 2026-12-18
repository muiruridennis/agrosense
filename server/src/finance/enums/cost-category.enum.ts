export enum CostCategory {
  FEED = 'feed',
  DAY_OLD_CHICKS = 'day_old_chicks', // chicks and pullets bought in
  VACCINE = 'vaccine',
  MEDICATION = 'medication', // drugs and vet services
  SUPPLEMENT = 'supplement',
  LITTER = 'litter',
  FUEL = 'fuel', // brooding gas / charcoal
  PACKAGING = 'packaging', // egg trays, bags
  LABOR = 'labor',
  UTILITIES = 'utilities', // water, electricity
  TRANSPORT = 'transport',
  REPAIRS = 'repairs', // repairs and maintenance
  CLEANING = 'cleaning', // disinfectants, cleaning
  OTHER = 'other',
}

/**
 * Direct (production) costs vs overhead. Gross margin = revenue - direct costs;
 * operating profit = gross margin - overhead.
 */
export const DIRECT_COST_CATEGORIES: ReadonlySet<CostCategory> = new Set([
  CostCategory.FEED,
  CostCategory.DAY_OLD_CHICKS,
  CostCategory.VACCINE,
  CostCategory.MEDICATION,
  CostCategory.SUPPLEMENT,
  CostCategory.LITTER,
  CostCategory.FUEL,
  CostCategory.PACKAGING,
]);

/** One-off, lumpy costs: excluded from spike/projection rules. */
export const LUMPY_COST_CATEGORIES: ReadonlySet<CostCategory> = new Set([
  CostCategory.DAY_OLD_CHICKS,
]);