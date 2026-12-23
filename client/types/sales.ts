// types/sales.ts
// Mirrors the backend Sales module enums, entities and DTOs.

// ── Enums (must mirror backend `sale.enums.ts` / `acknowledgement.enums.ts`) ──
export enum SaleCategory {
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

export enum PaymentTerms {
  CASH = "cash",
  CREDIT = "credit",
}

export enum SaleStatus {
  CONFIRMED = "confirmed",
  VOIDED = "voided",
}

export enum SaleUnit {
  TRAY = "tray",
  EGG = "egg",
  BIRD = "bird",
  KG = "kg",
  LITRE = "litre",
  BAG = "bag",
  UNIT = "unit",
}

export enum SalePaymentMethod {
  CASH = "cash",
  MPESA = "mpesa",
  BANK = "bank",
  OTHER = "other",
}

export enum AckMethod {
  SMS_CODE = "sms_code",
  MANUAL = "manual",
}

export enum AckStatus {
  PENDING = "pending",
  CONFIRMED = "confirmed",
  REPLACED = "replaced",
  FAILED = "failed",
}

// ── Settlement (mirrors sale-settlement.port.ts) ──────────────────────────────
export type SettlementStatus = "pending" | "unpaid" | "partial" | "paid" | "voided";

export interface SaleSettlementSummary {
  saleId: string;
  status: SettlementStatus;
  amountPaid: number;
  outstanding: number;
}

export interface SalePaymentView {
  id: string;
  paidDate: string; // YYYY-MM-DD
  method: SalePaymentMethod;
  reference: string | null;
  amount: number;
  notes: string | null;
  recordedBy: string | null;
  voidedAt: string | null;
  voidReason: string | null;
}

// ── Fulfilment (mirrors fulfilment.util.ts) ───────────────────────────────────
export type FulfilmentStatus = "none" | "partial" | "complete" | "over";

export interface SaleLineFulfilment {
  lineId: string;
  sold: number;
  dispatched: number;
}

export interface SaleFulfilment {
  status: FulfilmentStatus;
  lines: SaleLineFulfilment[];
}

// ── Entities ──────────────────────────────────────────────────────────────────
export interface SaleLine {
  id: string;
  saleId: string;
  position: number;
  description: string;
  stockItemId: string | null;
  quantity: number;
  unit: SaleUnit;
  unitPrice: number;
  lineTotal: number;
}

export interface Sale {
  id: string;
  farmId: string;
  buyerId: string | null;
  receiptNumber: string | null;
  saleDate: string; // YYYY-MM-DD
  category: SaleCategory;
  terms: PaymentTerms;
  dueDate: string | null;
  status: SaleStatus;
  totalAmount: number;
  revision: number;
  notes: string | null;
  recordedBy: string | null;
  updatedBy: string | null;
  voidedAt: string | null;
  voidedBy: string | null;
  voidReason: string | null;
  createdAt: string;
  updatedAt: string;
}

/** What GET /sales and GET /sales/:id return (SaleService.enrich). */
export interface SaleView extends Sale {
  lines: SaleLine[];
  buyerName: string | null;
  termsLocked: boolean;
  settlement: SaleSettlementSummary | null;
  fulfilment: SaleFulfilment | null;
}

export interface Buyer {
  id: string;
  farmId: string;
  name: string;
  phoneNumber: string;
  alternatePhone: string | null;
  idNumber: string | null;
  location: string | null;
  notes: string | null;
  createdBy: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** What GET /sales/:id/acknowledgement returns (AcknowledgementsService.AckView). */
export interface AckView {
  state: "none" | "pending" | "expired" | "confirmed";
  method: AckMethod | null;
  sentTo: string | null; // masked, e.g. +254712***678
  sentAt: string | null;
  expiresAt: string | null;
  confirmedAt: string | null;
  note: string | null;
}

// ── List envelopes ────────────────────────────────────────────────────────────
export interface SaleListResult {
  items: SaleView[];
  total: number;
}

export interface BuyerListResult {
  items: Buyer[];
  total: number;
}

// ── Create / update inputs ────────────────────────────────────────────────────
export interface SaleLineInput {
  id?: string | null;
  description: string;
  quantity: number;
  unit: SaleUnit;
  unitPrice: number;
  stockItemId?: string | null;
}

export interface PayNowInput {
  method: SalePaymentMethod;
  amount?: number;
  paidDate?: string;
  reference?: string;
}

export interface CreateSaleInput {
  saleDate: string;
  category: SaleCategory;
  lines: SaleLineInput[];
  buyerId?: string;
  dueDate?: string;
  expectedTotal?: number;
  receiptNumber?: string;
  notes?: string;
  payment?: PayNowInput;
  clientRequestId?: string;
}

export interface UpdateSaleInput {
  saleDate?: string;
  category?: SaleCategory;
  lines?: SaleLineInput[];
  expectedTotal?: number;
  dueDate?: string | null;
  notes?: string;
}

export interface RecordSalePaymentInput {
  amount: number;
  paidDate: string;
  method: SalePaymentMethod;
  reference?: string;
  notes?: string;
  clientRequestId?: string;
}

export interface CreateBuyerInput {
  name: string;
  phoneNumber: string;
  alternatePhone?: string;
  idNumber?: string;
  location?: string;
  notes?: string;
}

export type UpdateBuyerInput = Partial<CreateBuyerInput>;

export interface VoidRecordInput {
  reason: string;
}

// ── Filters ───────────────────────────────────────────────────────────────────
export interface SaleFilters {
  from?: string;
  to?: string;
  category?: SaleCategory;
  buyerId?: string;
  search?: string;
  includeVoided?: boolean;
  limit: number;
  offset: number;
}

export interface BuyerFilters {
  search?: string;
  includeArchived?: boolean;
  limit: number;
  offset: number;
}