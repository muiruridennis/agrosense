// lib/flock-records/form.ts
//
// Pure form logic for a daily flock record: value shape, parsing, validation
// and the payload builder. No React, no react-hook-form — so it can be unit
// tested on its own.
//
// Every input is held as a STRING. z.coerce / valueAsNumber turn an empty box
// into 0 (or NaN) and lose the difference between "left blank" and "0", which
// matters here: a blank optional field is omitted (or cleared on edit), while
// "0" is real data.

import { isStrictDay } from "./dates";
import type {
  ConsumptionPayload,
  CreateRecordPayload,
  EggCollectionPayload,
  EggQuantityPayload,
  FlockDailyRecord,
  SaveRecordPayload,
  UpdateRecordPayload,
} from "@/types/flock-records";

/** Eggs per tray — the API caps `looseEggs` at 29 for the same reason. */
export const TRAY_SIZE = 30;

export type EggEntryMode = "trays" | "count";
export type WeightMode = "none" | "sample" | "average";
export type EggSessionKey = "morning" | "afternoon" | "evening";

export const EGG_SESSIONS: ReadonlyArray<{
  key: EggSessionKey;
  label: string;
}> = [
  { key: "morning", label: "Morning" },
  { key: "afternoon", label: "Afternoon" },
  { key: "evening", label: "Evening" },
];

export interface EggSessionValues {
  trays: string;
  loose: string;
  count: string;
}

/** One "from stock" line: an inventory item and how much of it was used. */
export interface ConsumptionLineValues {
  itemId: string;
  quantity: string;
  notes: string;
}

/** What the form needs to know about an inventory item. */
export interface StockItemInfo {
  name: string;
  /** "feed" | "supplement" (inventory's StockCategory values) */
  category: string;
  /** Tracking unit, e.g. "kg" */
  unit: string;
  isActive: boolean;
}

export const FEED_CATEGORY = "feed";

export interface RecordFormValues {
  recordDate: string;

  mortalityCount: string;
  cullingCount: string;
  cullingReason: string;
  sickCount: string;
  healthNotes: string;

  feedConsumedKg: string;
  feedType: string;
  waterConsumedLitres: string;

  eggEntryMode: EggEntryMode;
  noEggs: boolean;
  eggs: Record<EggSessionKey, EggSessionValues>;

  weightMode: WeightMode;
  averageWeightKg: string;
  totalSampleWeightKg: string;
  sampleSize: string;
  weightNotes: string;

  houseTemperatureCelsius: string;
  notes: string;

  /** Stock used — posted to inventory and Finance when the record is approved. */
  consumptions: ConsumptionLineValues[];

  /** Owner editing an APPROVED record must acknowledge the population change. */
  confirmApprovedEdit: boolean;
}

/** What the validator needs to know about the flock and the situation. */
export interface RecordFormContext {
  mode: "create" | "edit";
  /** Today on the farm's calendar (YYYY-MM-DD). */
  today: string;
  /** Flock type can record eggs. */
  hasEggs: boolean;
  /** Eggs are expected today (laying flock in its production stage). */
  requireEggs: boolean;
  /** Flock type can record weights. */
  hasGrowth: boolean;
  /** An existing growth record can be changed but not removed via PATCH. */
  weightLocked: boolean;
  /** Most birds that may leave today (mortality + culls); null = don't check. */
  maxLoss: number | null;
  /** Most birds that may be sick; null = don't check. */
  maxSick: number | null;
  requireApprovedConfirm: boolean;
  /** Inventory items the lines can refer to (feed/supplement, plus any the record already used). */
  stockItems: ReadonlyMap<string, StockItemInfo>;
}

export interface FormIssue {
  path: string;
  message: string;
}

/* ═══════════════════════════════════════════════════════════════════════
   PARSING
   ═══════════════════════════════════════════════════════════════════════ */

const isBlank = (s: string) => s.trim() === "";

/** "" → null, "12" → 12, anything else → NaN. */
export function parseWhole(raw: string): number | null {
  const s = raw.trim();
  if (s === "") return null;
  return /^\d+$/.test(s) ? Number(s) : Number.NaN;
}

/** "" → null, "1.5" or "1,5" → 1.5 (decimal comma is common on phones). */
export function parseDecimal(raw: string): number | null {
  const s = raw.trim().replace(",", ".");
  if (s === "") return null;
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : Number.NaN;
}

/** Like parseDecimal but allows a leading minus (house temperature). */
export function parseSignedDecimal(raw: string): number | null {
  const s = raw.trim().replace(",", ".");
  if (s === "") return null;
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : Number.NaN;
}

/** Strip anything that can't be part of a whole number. */
export function sanitizeWhole(v: string): string {
  return v.replace(/\D/g, "");
}

/** Keep digits and at most one decimal separator. */
export function sanitizeDecimal(v: string, allowNegative = false): string {
  let out = v.replace(allowNegative ? /[^\d.,-]/g : /[^\d.,]/g, "");
  if (allowNegative) {
    out = out.replace(/(?!^)-/g, "");
  }
  const firstSep = out.search(/[.,]/);
  if (firstSep !== -1) {
    out =
      out.slice(0, firstSep + 1) + out.slice(firstSep + 1).replace(/[.,]/g, "");
  }
  return out;
}

const isBad = (n: number | null): n is number =>
  n !== null && Number.isNaN(n);

/* ═══════════════════════════════════════════════════════════════════════
   STOCK LINES
   ═══════════════════════════════════════════════════════════════════════ */

type StockMap = ReadonlyMap<string, StockItemInfo>;

/** Lines the farmer actually filled in (an item chosen). */
const chosenLines = (lines: ConsumptionLineValues[]) =>
  lines.filter((l) => l.itemId);

/**
 * True when any chosen line is a FEED item. Then the record's feed total is
 * DERIVED from those lines (the API ignores a typed total), so the "feed used"
 * box is replaced by the computed figure.
 */
export function hasFeedLines(
  lines: ConsumptionLineValues[],
  items: StockMap,
): boolean {
  return chosenLines(lines).some(
    (l) => items.get(l.itemId)?.category === FEED_CATEGORY,
  );
}

/** Total kg across FEED lines (blank/invalid quantities count as 0). */
export function feedLinesTotal(
  lines: ConsumptionLineValues[],
  items: StockMap,
): number {
  const total = chosenLines(lines).reduce((sum, l) => {
    if (items.get(l.itemId)?.category !== FEED_CATEGORY) return sum;
    const q = parseDecimal(l.quantity);
    return sum + (q === null || Number.isNaN(q) ? 0 : q);
  }, 0);
  return Math.round(total * 1000) / 1000;
}

/* ═══════════════════════════════════════════════════════════════════════
   EGGS & WEIGHT HELPERS (also used by the section components)
   ═══════════════════════════════════════════════════════════════════════ */

export function sessionIsFilled(
  s: EggSessionValues,
  mode: EggEntryMode,
): boolean {
  return mode === "trays"
    ? !isBlank(s.trays) || !isBlank(s.loose)
    : !isBlank(s.count);
}

/** Eggs in one session, or null when it's blank or not a valid number. */
export function sessionEggs(
  s: EggSessionValues,
  mode: EggEntryMode,
): number | null {
  if (!sessionIsFilled(s, mode)) return null;
  if (mode === "count") {
    const n = parseWhole(s.count);
    return n === null || Number.isNaN(n) ? null : n;
  }
  const trays = parseWhole(s.trays) ?? 0;
  const loose = parseWhole(s.loose) ?? 0;
  if (Number.isNaN(trays) || Number.isNaN(loose)) return null;
  return trays * TRAY_SIZE + loose;
}

export function totalEggs(v: RecordFormValues): number {
  if (v.noEggs) return 0;
  return EGG_SESSIONS.reduce(
    (sum, { key }) => sum + (sessionEggs(v.eggs[key], v.eggEntryMode) ?? 0),
    0,
  );
}

/** 328 → "10 trays + 28 loose". */
export function formatTrays(total: number): string {
  const full = Math.floor(total / TRAY_SIZE);
  const loose = total % TRAY_SIZE;
  if (total === 0) return "0 eggs";
  const parts: string[] = [];
  if (full > 0) parts.push(`${full} tray${full === 1 ? "" : "s"}`);
  if (loose > 0) parts.push(`${loose} loose`);
  return parts.join(" + ");
}

/** Average bird weight from a weighed sample, or null when incomplete. */
export function computedAverageKg(v: RecordFormValues): number | null {
  if (v.weightMode !== "sample") return null;
  const total = parseDecimal(v.totalSampleWeightKg);
  const size = parseWhole(v.sampleSize);
  if (total === null || size === null) return null;
  if (Number.isNaN(total) || Number.isNaN(size) || size < 1) return null;
  return total / size;
}

/* ═══════════════════════════════════════════════════════════════════════
   DEFAULTS & RECORD → VALUES
   ═══════════════════════════════════════════════════════════════════════ */

export const emptySession = (): EggSessionValues => ({
  trays: "",
  loose: "",
  count: "",
});

export function emptyValues(recordDate: string): RecordFormValues {
  return {
    recordDate,
    mortalityCount: "0",
    cullingCount: "0",
    cullingReason: "",
    sickCount: "0",
    healthNotes: "",
    feedConsumedKg: "",
    feedType: "",
    waterConsumedLitres: "",
    eggEntryMode: "trays",
    noEggs: false,
    eggs: {
      morning: emptySession(),
      afternoon: emptySession(),
      evening: emptySession(),
    },
    weightMode: "none",
    averageWeightKg: "",
    totalSampleWeightKg: "",
    sampleSize: "",
    weightNotes: "",
    houseTemperatureCelsius: "",
    notes: "",
    consumptions: [],
    confirmApprovedEdit: false,
  };
}

const str = (n: number | null | undefined): string =>
  n === null || n === undefined ? "" : String(n);

/** A raw egg count shown as trays + loose (and as a plain count). */
export function sessionFromEggs(n: number): EggSessionValues {
  if (!n) return emptySession();
  const full = Math.floor(n / TRAY_SIZE);
  const rem = n % TRAY_SIZE;
  return {
    trays: full > 0 ? String(full) : "",
    loose: rem > 0 ? String(rem) : "",
    count: String(n),
  };
}

/** Round to 3 decimals without float noise (1.85 * 12 → 22.2). */
const round3 = (n: number) => Math.round(n * 1000) / 1000;

export function recordToValues(r: FlockDailyRecord): RecordFormValues {
  const base = emptyValues(r.recordDate.slice(0, 10));
  const e = r.eggCollection;
  const g = r.growthRecord;

  const values: RecordFormValues = {
    ...base,
    mortalityCount: String(r.mortalityCount ?? 0),
    cullingCount: String(r.cullingCount ?? 0),
    cullingReason: r.cullingReason ?? "",
    sickCount: String(r.sickCount ?? 0),
    healthNotes: r.healthNotes ?? "",
    feedConsumedKg: str(r.feedConsumedKg),
    feedType: r.feedType ?? "",
    waterConsumedLitres: str(r.waterConsumedLitres),
    houseTemperatureCelsius: str(r.houseTemperatureCelsius),
    notes: r.notes ?? "",
    consumptions: (r.consumptions ?? []).map((line) => ({
      itemId: line.itemId,
      quantity: String(line.quantity),
      notes: line.notes ?? "",
    })),
  };

  if (e) {
    values.noEggs = e.totalEggs === 0;
    values.eggs = {
      morning: sessionFromEggs(e.morningEggs),
      afternoon: sessionFromEggs(e.afternoonEggs),
      evening: sessionFromEggs(e.eveningEggs),
    };
  }

  if (g) {
    values.weightNotes = g.notes ?? "";
    if (g.sampleSize) {
      values.weightMode = "sample";
      values.sampleSize = String(g.sampleSize);
      values.totalSampleWeightKg = String(
        round3(g.averageWeightKg * g.sampleSize),
      );
    } else {
      values.weightMode = "average";
      values.averageWeightKg = String(g.averageWeightKg);
    }
  }

  return values;
}

/* ═══════════════════════════════════════════════════════════════════════
   VALIDATION
   ═══════════════════════════════════════════════════════════════════════
   Mirrors what the API enforces so the farmer finds out at the field, not
   after a round trip. The server stays authoritative. */

export function validateRecordForm(
  v: RecordFormValues,
  c: RecordFormContext,
): FormIssue[] {
  const issues: FormIssue[] = [];
  const add = (path: string, message: string) => issues.push({ path, message });

  // ── Date ────────────────────────────────────────────────────────────
  if (c.mode === "create") {
    if (isBlank(v.recordDate)) add("recordDate", "Pick the day this record is for");
    else if (!isStrictDay(v.recordDate)) add("recordDate", "Enter a valid date");
    else if (v.recordDate > c.today)
      add("recordDate", "A record can't be dated in the future");
  }

  // ── Birds ───────────────────────────────────────────────────────────
  const mortality = parseWhole(v.mortalityCount);
  const culls = parseWhole(v.cullingCount);
  const sick = parseWhole(v.sickCount);

  if (isBad(mortality)) add("mortalityCount", "Whole number, 0 or more");
  if (isBad(culls)) add("cullingCount", "Whole number, 0 or more");
  if (isBad(sick)) add("sickCount", "Whole number, 0 or more");

  if (!isBad(mortality) && !isBad(culls) && c.maxLoss !== null) {
    const lost = (mortality ?? 0) + (culls ?? 0);
    if (lost > c.maxLoss) {
      add(
        "mortalityCount",
        `Deaths + culls (${lost}) are more than the ${c.maxLoss} birds in the flock`,
      );
    }
  }
  if (!isBad(sick) && c.maxSick !== null && (sick ?? 0) > c.maxSick) {
    add("sickCount", `More than the ${c.maxSick} birds in the flock`);
  }

  if (!isBad(culls) && (culls ?? 0) > 0) {
    if (isBlank(v.cullingReason)) {
      add("cullingReason", "Say why birds were culled");
    } else if (v.cullingReason.trim().length > 100) {
      add("cullingReason", "Keep it under 100 characters");
    }
  }
  if (v.healthNotes.length > 500)
    add("healthNotes", "Keep it under 500 characters");

  // ── Feed & water ────────────────────────────────────────────────────
  // With a FEED line the total comes from the stock lines, so there is
  // nothing to type — and nothing to validate.
  if (!hasFeedLines(v.consumptions, c.stockItems)) {
    const feed = parseDecimal(v.feedConsumedKg);
    if (feed === null) add("feedConsumedKg", "Enter the feed used (0 if none)");
    else if (Number.isNaN(feed))
      add("feedConsumedKg", "Enter a number, e.g. 12.5");
  }

  if (v.feedType.trim().length > 50)
    add("feedType", "Keep it under 50 characters");

  const water = parseDecimal(v.waterConsumedLitres);
  if (isBad(water)) add("waterConsumedLitres", "Enter a number, e.g. 40");

  // ── Stock lines ─────────────────────────────────────────────────────
  const seen = new Set<string>();
  v.consumptions.forEach((line, i) => {
    const base = `consumptions.${i}`;
    const qty = parseDecimal(line.quantity);

    if (!line.itemId) {
      add(`${base}.itemId`, "Choose an item");
    } else {
      if (seen.has(line.itemId)) {
        add(`${base}.itemId`, "Already added — use one line per item");
      }
      seen.add(line.itemId);
      const info = c.stockItems.get(line.itemId);
      if (info?.category === FEED_CATEGORY && info.unit !== "kg") {
        add(`${base}.itemId`, `${info.name} is tracked in ${info.unit}; feed must be tracked in kg`);
      }
    }

    if (qty === null) add(`${base}.quantity`, "Enter how much was used");
    else if (Number.isNaN(qty) || qty <= 0)
      add(`${base}.quantity`, "Enter an amount above 0");
    else if (Math.round(qty * 1000) / 1000 !== qty)
      add(`${base}.quantity`, "Up to 3 decimal places");

    if (line.notes.length > 500) add(`${base}.notes`, "Keep it under 500 characters");
  });

  // ── Eggs ────────────────────────────────────────────────────────────
  if (c.hasEggs && !v.noEggs) {
    let anyFilled = false;
    for (const { key } of EGG_SESSIONS) {
      const s = v.eggs[key];
      if (!sessionIsFilled(s, v.eggEntryMode)) continue;
      anyFilled = true;
      if (v.eggEntryMode === "count") {
        if (isBad(parseWhole(s.count)))
          add(`eggs.${key}.count`, "Whole number, 0 or more");
      } else {
        if (isBad(parseWhole(s.trays)))
          add(`eggs.${key}.trays`, "Whole number, 0 or more");
        const loose = parseWhole(s.loose);
        if (isBad(loose)) add(`eggs.${key}.loose`, "Whole number, 0 or more");
        else if (loose !== null && loose >= TRAY_SIZE)
          add(
            `eggs.${key}.loose`,
            `Loose eggs are the ones short of a full tray (0–${TRAY_SIZE - 1})`,
          );
      }
    }
    if (!anyFilled && c.requireEggs) {
      add(
        "eggs.root",
        "Enter at least one collection, or tick “No eggs collected today”",
      );
    }
  }

  // ── Weight ──────────────────────────────────────────────────────────
  if (c.hasGrowth) {
    if (v.weightMode === "none" && c.weightLocked) {
      add("weightMode", "This record already has a weigh-in — edit it instead");
    }
    if (v.weightMode === "average") {
      const avg = parseDecimal(v.averageWeightKg);
      if (avg === null) add("averageWeightKg", "Enter the average weight");
      else if (Number.isNaN(avg) || avg <= 0 || avg > 10)
        add("averageWeightKg", "Enter a weight between 0 and 10 kg");
    }
    if (v.weightMode === "sample") {
      const total = parseDecimal(v.totalSampleWeightKg);
      const size = parseWhole(v.sampleSize);
      if (total === null) add("totalSampleWeightKg", "Enter the total weight");
      else if (Number.isNaN(total) || total <= 0)
        add("totalSampleWeightKg", "Enter a weight above 0");
      if (size === null) add("sampleSize", "How many birds were weighed?");
      else if (Number.isNaN(size) || size < 1)
        add("sampleSize", "At least 1 bird");
      const avg = computedAverageKg(v);
      if (avg !== null && avg > 10)
        add("totalSampleWeightKg", "That averages over 10 kg a bird — check the figures");
    }
    if (v.weightMode !== "none" && v.weightNotes.length > 500)
      add("weightNotes", "Keep it under 500 characters");
  }

  // ── Environment & notes ─────────────────────────────────────────────
  const temp = parseSignedDecimal(v.houseTemperatureCelsius);
  if (isBad(temp) || (temp !== null && (temp < -10 || temp > 50)))
    add("houseTemperatureCelsius", "Between -10 and 50 °C");
  if (v.notes.length > 2000) add("notes", "Keep it under 2000 characters");

  if (c.requireApprovedConfirm && !v.confirmApprovedEdit)
    add("confirmApprovedEdit", "Tick to confirm you want to change an approved record");

  return issues;
}

/* ═══════════════════════════════════════════════════════════════════════
   PAYLOAD
   ═══════════════════════════════════════════════════════════════════════ */

export interface PayloadOptions {
  mode: "create" | "edit";
  /** Save AND submit for review in one request. */
  submit: boolean;
  hasEggs: boolean;
  hasGrowth: boolean;
  /** Needed to tell FEED lines (which derive the feed total) from supplements. */
  stockItems: ReadonlyMap<string, StockItemInfo>;
  /** The record being edited (needed to explicitly clear removed values). */
  original?: FlockDailyRecord | null;
}

function setText(
  body: SaveRecordPayload,
  key: "feedType" | "healthNotes" | "notes",
  raw: string,
  edit: boolean,
) {
  const value = raw.trim();
  if (value) body[key] = value;
  else if (edit) body[key] = ""; // the API treats "" as "clear"
}

const originalSessionEggs = (
  r: FlockDailyRecord | null | undefined,
  key: EggSessionKey,
): number => {
  const e = r?.eggCollection;
  if (!e) return 0;
  return key === "morning"
    ? e.morningEggs
    : key === "afternoon"
      ? e.afternoonEggs
      : e.eveningEggs;
};

function buildEggs(
  v: RecordFormValues,
  o: PayloadOptions,
): EggCollectionPayload | undefined {
  const edit = o.mode === "edit";
  const out: EggCollectionPayload = {};

  if (v.noEggs) {
    out.morning = { eggs: 0 };
    if (edit) {
      for (const { key } of EGG_SESSIONS) {
        if (key !== "morning" && originalSessionEggs(o.original, key) > 0)
          out[key] = { eggs: 0 };
      }
    }
    return out;
  }

  for (const { key } of EGG_SESSIONS) {
    const n = sessionEggs(v.eggs[key], v.eggEntryMode);
    if (n !== null) {
      // Always send the resolved raw count: one unambiguous shape, and no
      // dependence on how a 0-tray session is interpreted server-side.
      const q: EggQuantityPayload = { eggs: n };
      out[key] = q;
    } else if (edit && originalSessionEggs(o.original, key) > 0) {
      out[key] = { eggs: 0 }; // session was emptied — clear it explicitly
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function buildBody(v: RecordFormValues, o: PayloadOptions): SaveRecordPayload {
  const edit = o.mode === "edit";
  const culls = parseWhole(v.cullingCount) ?? 0;

  const feedFromStock = hasFeedLines(v.consumptions, o.stockItems);

  const body: SaveRecordPayload = {
    mortalityCount: parseWhole(v.mortalityCount) ?? 0,
    cullingCount: culls,
    sickCount: parseWhole(v.sickCount) ?? 0,
  };
  // The API derives the feed total from FEED lines and refuses a typed total
  // that would disagree with the stock deducted, so don't send one.
  if (!feedFromStock) body.feedConsumedKg = parseDecimal(v.feedConsumedKg) ?? 0;

  // The API requires a reason iff culls > 0 and rejects one when culls = 0.
  if (culls > 0) body.cullingReason = v.cullingReason.trim();
  else if (edit) body.cullingReason = "";

  setText(body, "feedType", v.feedType, edit);
  setText(body, "healthNotes", v.healthNotes, edit);
  setText(body, "notes", v.notes, edit);

  const water = parseDecimal(v.waterConsumedLitres);
  if (water !== null) body.waterConsumedLitres = water;
  else if (edit) body.waterConsumedLitres = null;

  const temp = parseSignedDecimal(v.houseTemperatureCelsius);
  if (temp !== null) body.houseTemperatureCelsius = temp;
  else if (edit) body.houseTemperatureCelsius = null;

  if (o.hasEggs) {
    const eggs = buildEggs(v, o);
    if (eggs) body.eggCollection = eggs;
  }

  if (o.hasGrowth && v.weightMode !== "none") {
    const notes = v.weightNotes.trim();
    if (v.weightMode === "sample") {
      body.growthRecord = {
        totalSampleWeightKg: parseDecimal(v.totalSampleWeightKg) ?? 0,
        sampleSize: parseWhole(v.sampleSize) ?? 1,
      };
    } else {
      body.growthRecord = {
        averageWeightKg: parseDecimal(v.averageWeightKg) ?? 0,
      };
    }
    if (notes) body.growthRecord.notes = notes;
    else if (edit && o.original?.growthRecord?.notes) body.growthRecord.notes = "";
  }

  // Stock lines replace the whole list: omitted = unchanged, [] = clear.
  const lines = chosenLines(v.consumptions).map((l) => {
    const notes = l.notes.trim();
    const line: ConsumptionPayload = {
      itemId: l.itemId,
      quantity: Math.round((parseDecimal(l.quantity) ?? 0) * 1000) / 1000,
    };
    if (notes) line.notes = notes;
    return line;
  });
  if (lines.length > 0 || (edit && (o.original?.consumptions?.length ?? 0) > 0)) {
    body.consumptions = lines;
  }

  if (o.submit) body.submit = true;
  return body;
}

export function toCreatePayload(
  v: RecordFormValues,
  o: Omit<PayloadOptions, "mode" | "original">,
): CreateRecordPayload {
  const body = buildBody(v, { ...o, mode: "create" });
  return { ...body, recordDate: v.recordDate };
}

/** The date is not editable on an existing record, so it is never sent. */
export function toUpdatePayload(
  v: RecordFormValues,
  o: Omit<PayloadOptions, "mode">,
): UpdateRecordPayload {
  return buildBody(v, { ...o, mode: "edit" });
}