/**
 * Product category of a sale. Same values as Finance's RevenueCategory on
 * purpose: Finance maps by value, so neither module imports the other's enum.
 */
export enum SaleCategory {
  // Poultry
  EGGS = 'eggs',
  BROILERS = 'broilers',
  BREEDING_STOCK = 'breeding_stock',
  LIVE_BIRDS = 'live_birds',

  // Dairy
  MILK = 'milk',
  CALVES = 'calves',
  CULLED_ANIMALS = 'culled_animals',

  // Small ruminants
  MEAT = 'meat',
  BREEDING_ANIMALS = 'breeding_animals',
  WOOL = 'wool',

  // Crops
  CROP = 'crop',
  MAIZE = 'maize',
  BEANS = 'beans',
  VEGETABLES = 'vegetables',

  // Other
  BYPRODUCTS = 'byproducts',
  MISC = 'misc',
}

/**
 * CASH    fully paid at the time of sale.
 * CREDIT  not fully paid at the time of sale; needs a buyer and a due date.
 * Derived by the service from the payment made at creation, then stored so
 * the agreed terms are visible without asking Finance.
 */
export enum PaymentTerms {
  CASH = 'cash',
  CREDIT = 'credit',
}

export enum SaleStatus {
  CONFIRMED = 'confirmed',
  VOIDED = 'voided',
}

/** Units a sale line can be priced in. Finance maps these to its own FinanceUnit. */
export enum SaleUnit {
  TRAY = 'tray', // 30 eggs
  EGG = 'egg',
  BIRD = 'bird',
  KG = 'kg',
  LITRE = 'litre',
  BAG = 'bag',
  UNIT = 'unit',
}

export enum SalePaymentMethod {
  CASH = 'cash',
  MPESA = 'mpesa',
  BANK = 'bank',
  OTHER = 'other',
}

export const EGGS_PER_TRAY = 30;
