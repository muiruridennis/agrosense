// app/dashboard/farms/[farmId]/flocks/components/records/form/RecordFormPage.tsx
//
// One form for creating AND editing a daily record. It replaces both the
// old dialog and the inline page form, so there is a single place where the
// rules live. Lives at:
//   …/flocks/[flockId]/records/new            (?date=YYYY-MM-DD optional)
//   …/flocks/[flockId]/records/[recordId]/edit
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Flag, Info } from "lucide-react";
import { FormProvider, useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { useFlock } from "@/lib/hooks/usePoultry";
import { useCurrentStock } from "@/lib/hooks/useInventory";
import {
  useCreateDailyRecord,
  useDailyRecord,
  useFlockRecordsPage,
  useRecordCoverage,
  useRecordOnDate,
  useUpdateDailyRecord,
} from "@/lib/hooks/useFlockDailyRecords";
import {
  addDays,
  dayLabel,
  formatDateTime,
  formatDay,
  isStrictDay,
  todayInFarmTz,
} from "@/lib/flock-records/dates";
import {
  emptyValues,
  feedLinesTotal,
  hasFeedLines,
  parseWhole,
  recordToValues,
  toCreatePayload,
  toUpdatePayload,
  type ConsumptionLineValues,
  type RecordFormContext,
  type RecordFormValues,
  type StockItemInfo,
} from "@/lib/flock-records/form";
import { createRecordResolver } from "@/lib/flock-records/form-resolver";
import { hasCapability } from "@/app/dashboard/farms/[farmId]/flocks/capabilities";
import type { Flock } from "@/types";
import { StockCategory, type CurrentStock } from "@/types/inventory";
import type { FlockDailyRecord } from "@/types/flock-records";
import { cn } from "@/lib/utils";

import { RecordStatusBadge } from "../../../../components/records/RecordStatusBadge";
import {
  CountField,
  DecimalField,
  FieldShell,
  NoteField,
  SectionCard,
  TextField,
  type FieldName,
} from "../../../../components/records/form/fields";
import { ConsumptionSection, type StockOption } from "../../../../components/records/form/ConsumptionSection";
import { WeightSection } from "../../../../components/records/form//WeightSection";
import { EggSection } from "../../../../components/records/form/EggSection";

const FEED_TYPES = [
  "Chick mash",
  "Growers mash",
  "Layers mash",
  "Broiler starter",
  "Broiler finisher",
];

/* ═══════════════════════════════════════════════════════════════════════
   LOADER — resolves the flock (and record) before the form mounts, so the
   form is created once with real defaults and never needs reset() effects.
   ═══════════════════════════════════════════════════════════════════════ */

interface Props {
  farmId: string;
  flockId: string;
  /** Present when editing. */
  recordId?: string;
  /** Pre-selected day for a new record (from a "missing day" link). */
  initialDate?: string | null;
}

export function RecordFormPage({ farmId, flockId, recordId, initialDate }: Props) {
  const mode = recordId ? "edit" : "create";
  const backHref = `/dashboard/farms/${farmId}/flocks/${flockId}?tab=records`;

  const flockQuery = useFlock(farmId, flockId);
  const recordQuery = useDailyRecord(farmId, flockId, recordId);

  if (flockQuery.isLoading || (mode === "edit" && recordQuery.isLoading)) {
    return <FormSkeleton />;
  }

  const flock = flockQuery.data;
  const record = recordQuery.data ?? null;

  if (!flock) {
    return (
      <Notice
        backHref={backHref}
        title="Flock not found"
        body="It may have been deleted, or you don't have access."
      />
    );
  }
  if (mode === "edit" && !record) {
    return (
      <Notice
        backHref={backHref}
        title="Record not found"
        body="It may have been deleted."
      />
    );
  }
  if (flock.status !== "active") {
    return (
      <Notice
        backHref={backHref}
        title={`This flock is ${flock.status}`}
        body="Daily records can only be added to or changed on active flocks."
      />
    );
  }
  if (record && !record.capabilities.canEdit) {
    return (
      <Notice
        backHref={backHref}
        title="You can't edit this record"
        body={
          record.status === "submitted" || record.status === "approved"
            ? `It's ${record.status}. Only the farm owner can change it, or a reviewer can flag it and send it back.`
            : "Only the person who created it, or the farm owner, can edit it."
        }
      />
    );
  }

  return (
    <RecordFormInner
      key={record?.id ?? "new"}
      farmId={farmId}
      flockId={flockId}
      flock={flock}
      record={record}
      initialDate={initialDate ?? null}
      backHref={backHref}
    />
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   FORM
   ═══════════════════════════════════════════════════════════════════════ */

interface InnerProps {
  farmId: string;
  flockId: string;
  flock: Flock;
  record: FlockDailyRecord | null;
  initialDate: string | null;
  backHref: string;
}

type Intent = "draft" | "submit";

interface ActionSpec {
  intent: Intent;
  label: string;
  primary: boolean;
}

/** Which buttons to offer, from the record's state and the caller's rights. */
function actionsFor(record: FlockDailyRecord | null): {
  actions: ActionSpec[];
  note?: string;
} {
  if (!record) {
    return {
      actions: [
        { intent: "draft", label: "Save draft", primary: false },
        { intent: "submit", label: "Submit for review", primary: true },
      ],
    };
  }
  switch (record.status) {
    case "draft":
      return {
        actions: [
          { intent: "draft", label: "Save draft", primary: !record.capabilities.canSubmit },
          ...(record.capabilities.canSubmit
            ? [{ intent: "submit" as const, label: "Submit for review", primary: true }]
            : []),
        ],
      };
    case "flagged":
      return {
        actions: [
          { intent: "draft", label: "Save as draft", primary: false },
          { intent: "submit", label: "Save & resubmit", primary: true },
        ],
        note: "Saving as a draft keeps this out of the review queue until you resubmit.",
      };
    case "submitted":
      return {
        actions: [
          { intent: "draft", label: "Save as draft", primary: false },
          { intent: "submit", label: "Save changes", primary: true },
        ],
        note: "“Save as draft” pulls this record out of the review queue.",
      };
    case "approved":
      return {
        actions: [{ intent: "draft", label: "Save changes", primary: true }],
      };
  }
}

const SECTION_ORDER: Array<{ id: string; keys: string[] }> = [
  { id: "section-day", keys: ["recordDate"] },
  {
    id: "section-birds",
    keys: ["mortalityCount", "cullingCount", "cullingReason", "sickCount", "healthNotes"],
  },
  { id: "section-feed", keys: ["feedConsumedKg", "feedType", "waterConsumedLitres"] },
  { id: "section-stock", keys: ["consumptions"] },
  { id: "section-eggs", keys: ["eggs"] },
  {
    id: "section-weight",
    keys: ["weightMode", "averageWeightKg", "totalSampleWeightKg", "sampleSize", "weightNotes"],
  },
  { id: "section-notes", keys: ["houseTemperatureCelsius", "notes", "confirmApprovedEdit"] },
];

/** Best-effort: attach a server message to the field it is about. */
function fieldForServerMessage(message: string): FieldName | null {
  const m = message.toLowerCase();
  if (m.includes("culling reason") || m.includes("cullingreason")) return "cullingReason";
  if (m.includes("already exists") || m.includes("future") || m.includes("recorddate"))
    return "recordDate";
  if (m.includes("sick")) return "sickCount";
  if (m.includes("population") || m.includes("mortality") || m.includes("cull"))
    return "mortalityCount";
  if (m.includes("feed")) return "feedConsumedKg";
  return null;
}

function RecordFormInner({
  farmId,
  flockId,
  flock,
  record,
  initialDate,
  backHref,
}: InnerProps) {
  const router = useRouter();
  const mode = record ? "edit" : "create";
  const today = useMemo(() => todayInFarmTz(), []);

  const hasEggs = hasCapability(flock.type, "egg_production");
  const hasGrowth = hasCapability(flock.type, "growth_tracking");
  // Layers only lay once they reach production — brooding/growing pullets
  // legitimately have no eggs, so don't force an egg entry on them.
  const requireEggs = hasEggs && flock.currentStage === "production";

  // An approved record's deaths/culls are already subtracted from the flock,
  // so editing it may use that headroom back.
  const relief =
    record?.status === "approved"
      ? record.mortalityCount + record.cullingCount
      : 0;

  /* ── Inventory: what can be picked, and what is on hand ─────────────── */
  const stockQuery = useCurrentStock(farmId);
  const stockOptions = useMemo<StockOption[]>(() => {
    // (useCurrentStock reads `.data` off a value typed as the array itself, so
    // its result is not inferred — state the element type here.)
    const list: StockOption[] = ((stockQuery.data ?? []) as CurrentStock[])
      .filter(
        (s) =>
          s.category === StockCategory.FEED ||
          s.category === StockCategory.SUPPLEMENT,
      )
      .map((s) => ({
        id: s.itemId,
        name: s.itemName,
        category: String(s.category),
        unit: String(s.unit),
        onHand: s.quantityOnHand,
        active: s.isActive,
      }));
    // An item this record already used may have been deactivated since.
    const known = new Set(list.map((o) => o.id));
    for (const line of record?.consumptions ?? []) {
      if (!known.has(line.itemId)) {
        list.push({
          id: line.itemId,
          name: line.itemName,
          category: line.category,
          unit: line.unit,
          onHand: null,
          active: false,
        });
      }
    }
    return list;
  }, [stockQuery.data, record]);

  const stockItems = useMemo(
    () =>
      new Map<string, StockItemInfo>(
        stockOptions.map((o) => [
          o.id,
          { name: o.name, category: o.category, unit: o.unit, isActive: o.active },
        ]),
      ),
    [stockOptions],
  );

  // The flock's latest record, so "same as last time" is one tap.
  const latestQuery = useFlockRecordsPage(
    farmId,
    flockId,
    { page: 1, limit: 1, order: "desc" },
    { enabled: mode === "create" },
  );
  const lastRecord = latestQuery.data?.data[0];
  const last = useMemo(() => {
    if (!lastRecord || !lastRecord.consumptions?.length) return null;
    return {
      date: lastRecord.recordDate.slice(0, 10),
      lines: lastRecord.consumptions.map<ConsumptionLineValues>((line) => ({
        itemId: line.itemId,
        quantity: String(line.quantity),
        notes: line.notes ?? "",
      })),
    };
  }, [lastRecord]);

  const ctx = useMemo<RecordFormContext>(
    () => ({
      mode,
      today,
      hasEggs,
      requireEggs,
      hasGrowth,
      weightLocked: !!record?.growthRecord,
      maxLoss: flock.currentCount + relief,
      maxSick: flock.currentCount,
      requireApprovedConfirm: record?.status === "approved",
      stockItems,
    }),
    [
      mode,
      today,
      hasEggs,
      requireEggs,
      hasGrowth,
      record,
      flock.currentCount,
      relief,
      stockItems,
    ],
  );
  const resolver = useMemo(() => createRecordResolver(ctx), [ctx]);

  const [defaults] = useState<RecordFormValues>(() => {
    if (record) return recordToValues(record);
    const start =
      initialDate && isStrictDay(initialDate) && initialDate <= today
        ? initialDate
        : today;
    return emptyValues(start);
  });

  const form = useForm<RecordFormValues>({
    defaultValues: defaults,
    resolver,
    mode: "onTouched",
    reValidateMode: "onChange",
  });
  const { control, setValue, register, formState } = form;

  const create = useCreateDailyRecord(farmId, flockId);
  const update = useUpdateDailyRecord(farmId, flockId);
  const busy = create.isPending || update.isPending;

  const [serverError, setServerError] = useState<string | null>(null);
  const leavingRef = useRef(false);

  /* ── Live values used by this component ────────────────────────────── */
  const date = useWatch({ control, name: "recordDate" });
  const mortality = useWatch({ control, name: "mortalityCount" });
  const culls = useWatch({ control, name: "cullingCount" });
  const sick = useWatch({ control, name: "sickCount" });
  const confirmApproved = useWatch({ control, name: "confirmApprovedEdit" });
  const stockLines = useWatch({ control, name: "consumptions" }) ?? [];
  const feedFromStock = hasFeedLines(stockLines, stockItems);
  const feedFromStockKg = feedLinesTotal(stockLines, stockItems);

  const cullsN = parseWhole(culls) ?? 0;
  const sickN = parseWhole(sick) ?? 0;
  const lost = (parseWhole(mortality) ?? 0) + cullsN;
  const flockAfter = flock.currentCount + relief - lost;

  /* ── Day: shortcuts and "already exists" detection (create only) ────── */
  const dateUsable = isStrictDay(date) && date <= today;
  const existingQuery = useRecordOnDate(
    farmId,
    flockId,
    date,
    mode === "create" && dateUsable,
  );
  const existing = mode === "create" ? existingQuery.data : null;

  const coverage = useRecordCoverage(
    farmId,
    flockId,
    addDays(today, -13),
    today,
    mode === "create",
  );
  const missingDates = useMemo(
    () => new Set(coverage.data?.missingDates ?? []),
    [coverage.data],
  );
  const quickDays = useMemo(() => {
    const missingNewestFirst = [...missingDates].sort().reverse();
    return [today, ...missingNewestFirst.filter((d) => d !== today)].slice(0, 6);
  }, [missingDates, today]);

  const editHrefFor = (id: string) =>
    `/dashboard/farms/${farmId}/flocks/${flockId}/records/${id}/edit`;

  /* ── Leaving with unsaved edits ────────────────────────────────────── */
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (formState.isDirty && !leavingRef.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [formState.isDirty]);

  /* ── Saving ────────────────────────────────────────────────────────── */
  const persist = async (values: RecordFormValues, submit: boolean) => {
    setServerError(null);
    try {
      if (record) {
        await update.mutateAsync({
          recordId: record.id,
          data: toUpdatePayload(values, {
            submit,
            hasEggs,
            hasGrowth,
            stockItems,
            original: record,
          }),
        });
      } else {
        await create.mutateAsync(
          toCreatePayload(values, { submit, hasEggs, hasGrowth, stockItems }),
        );
      }
      leavingRef.current = true;
      router.replace(backHref);
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Couldn't save the record. Check your connection and try again.";
      setServerError(message);

      if (error instanceof ApiError && error.statusCode === 409) {
        // Someone (or another device) already logged this day.
        existingQuery.refetch();
        form.setError("recordDate", { type: "server", message });
      } else {
        const field = fieldForServerMessage(message);
        if (field) form.setError(field, { type: "server", message });
      }
    }
  };

  const onInvalid = () => {
    const errors = form.formState.errors as Record<string, unknown>;
    const first = SECTION_ORDER.find((s) => s.keys.some((k) => k in errors));
    if (first) {
      requestAnimationFrame(() =>
        document
          .getElementById(first.id)
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    }
  };

  const run = (intent: Intent) =>
    form.handleSubmit((values) => persist(values, intent === "submit"), onInvalid)();

  const { actions, note } = actionsFor(record);
  const blocked = busy || (mode === "create" && !!existing);

  const reviewNote =
    record?.reviewNote &&
    (record.status === "flagged" || record.status === "draft")
      ? record
      : null;

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={(e) => e.preventDefault()}
        className="mx-auto max-w-2xl px-4 pb-6 pt-5 sm:px-6"
      >
        {/* ── Header ─────────────────────────────────────────────────── */}
        <Link
          href={backHref}
          className="inline-flex items-center gap-1 text-[12px] text-foreground-subtle hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Records
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-foreground">
              {record
                ? `Edit record · ${formatDay(record.recordDate, "long")}`
                : "Log daily record"}
            </h1>
            <p className="mt-0.5 text-[12px] capitalize text-foreground-subtle">
              {flock.type} · {flock.breed} ·{" "}
              {flock.currentCount.toLocaleString()} birds
            </p>
          </div>
          {record && <RecordStatusBadge status={record.status} />}
        </div>

        <div className="mt-5 space-y-4">
          {/* ── Reviewer's note ──────────────────────────────────────── */}
          {reviewNote && (
            <Callout tone="danger" icon={<Flag className="h-4 w-4" />}>
              <p className="font-semibold">
                Flagged
                {reviewNote.reviewedBy ? ` by ${reviewNote.reviewedBy.fullName}` : ""}
                {reviewNote.reviewedAt
                  ? ` · ${formatDateTime(reviewNote.reviewedAt)}`
                  : ""}
              </p>
              <p className="mt-1 whitespace-pre-wrap">{reviewNote.reviewNote}</p>
            </Callout>
          )}

          {record?.status === "submitted" && (
            <Callout tone="info" icon={<Info className="h-4 w-4" />}>
              This record is waiting for review. Saving it as a draft takes it
              out of the review queue until it is submitted again.
            </Callout>
          )}

          {record?.status === "approved" && (
            <Callout tone="warning" icon={<AlertTriangle className="h-4 w-4" />}>
              This record is approved and already counted in the flock&apos;s
              numbers. Changes apply immediately and don&apos;t go back through
              review.
            </Callout>
          )}

          {/* ── Day ──────────────────────────────────────────────────── */}
          <SectionCard
            id="section-day"
            title={mode === "create" ? "Which day?" : "Day"}
            description={
              mode === "create"
                ? "One record per flock per day."
                : "To log a different day, create a new record."
            }
          >
            {mode === "create" ? (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {quickDays.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() =>
                        setValue("recordDate", d, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors",
                        date === d
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-foreground-muted hover:bg-muted/50",
                      )}
                    >
                      {dayLabel(d, today)}
                      {missingDates.has(d) && (
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-warning"
                          title="No record yet"
                        />
                      )}
                    </button>
                  ))}
                </div>
                <FieldShell
                  id="recordDate"
                  label="Date"
                  required
                  error={formState.errors.recordDate?.message}
                >
                  <Input
                    id="recordDate"
                    type="date"
                    max={today}
                    className="h-10 sm:max-w-[200px]"
                    aria-invalid={!!formState.errors.recordDate}
                    {...register("recordDate")}
                  />
                </FieldShell>

                {existing && (
                  <Callout tone="warning" icon={<AlertTriangle className="h-4 w-4" />}>
                    A <strong>{existing.status}</strong> record already exists for{" "}
                    {formatDay(date, "long")}.{" "}
                    {existing.capabilities.canEdit ? (
                      <Link
                        href={editHrefFor(existing.id)}
                        className="font-semibold underline"
                      >
                        Open it
                      </Link>
                    ) : (
                      <Link
                        href={`${backHref}&record=${existing.id}`}
                        className="font-semibold underline"
                      >
                        View it
                      </Link>
                    )}{" "}
                    instead of creating a duplicate.
                  </Callout>
                )}
              </>
            ) : (
              <p className="text-[13px] font-medium text-foreground">
                {formatDay(date, "long")}
              </p>
            )}
          </SectionCard>

          {/* ── Birds ────────────────────────────────────────────────── */}
          <SectionCard
            id="section-birds"
            title="Birds"
            description="Deaths, culls and sick birds today."
            aside={
              <span
                className={cn(
                  "shrink-0 text-right text-[11px] tabular-nums",
                  flockAfter < 0 ? "text-destructive" : "text-foreground-subtle",
                )}
                title="The flock size updates when records are approved"
              >
                Flock now {flock.currentCount.toLocaleString()}
                {lost > 0 && ` → ${flockAfter.toLocaleString()}`}
              </span>
            }
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <CountField name="mortalityCount" label="Deaths" />
              <CountField name="cullingCount" label="Culled" />
              <CountField name="sickCount" label="Sick" />
            </div>
            {cullsN > 0 && (
              <TextField
                name="cullingReason"
                label="Why were birds culled?"
                required
                maxLength={100}
                placeholder="e.g. injured, lame, stunted"
              />
            )}
            {sickN > 0 && (
              <NoteField
                name="healthNotes"
                label="What are you seeing? (optional)"
                maxLength={500}
                rows={2}
                placeholder="Symptoms, which house area, any treatment given"
              />
            )}
          </SectionCard>

          {/* ── Feed & water ─────────────────────────────────────────── */}
          <SectionCard
            id="section-feed"
            title="Feed & water"
            description="Total used in the whole house today."
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {feedFromStock ? (
                <div className="space-y-1.5">
                  <span className="block text-[12px] font-medium text-foreground">
                    Feed used
                  </span>
                  <div className="flex h-10 items-center justify-between rounded-md border border-border bg-muted/40 px-3 text-[13px]">
                    <span className="font-semibold tabular-nums">
                      {feedFromStockKg.toLocaleString(undefined, {
                        maximumFractionDigits: 3,
                      })}{" "}
                      kg
                    </span>
                    <span className="text-[11px] text-foreground-subtle">
                      from stock below
                    </span>
                  </div>
                </div>
              ) : (
                <DecimalField
                  name="feedConsumedKg"
                  label="Feed used"
                  unit="kg"
                  required
                  placeholder="0"
                  hint="Enter 0 if none was used."
                />
              )}
              <DecimalField
                name="waterConsumedLitres"
                label="Water used (optional)"
                unit="L"
              />
            </div>
            {!feedFromStock && (
              <>
                <TextField
                  name="feedType"
                  label="Feed type (optional)"
                  maxLength={50}
                  list="feed-types"
                  placeholder="e.g. Layers mash"
                />
                <datalist id="feed-types">
                  {FEED_TYPES.map((f) => (
                    <option key={f} value={f} />
                  ))}
                </datalist>
              </>
            )}
          </SectionCard>

          <ConsumptionSection
            options={stockOptions}
            loading={stockQuery.isLoading}
            last={last}
            approved={record?.status === "approved"}
          />

          {hasEggs && <EggSection required={requireEggs} />}
          {hasGrowth && <WeightSection locked={!!record?.growthRecord} />}

          {/* ── House & notes ────────────────────────────────────────── */}
          <SectionCard
            id="section-notes"
            title="House & notes"
            description="Optional."
          >
            <DecimalField
              name="houseTemperatureCelsius"
              label="House temperature"
              unit="°C"
              allowNegative
              className="sm:max-w-[220px]"
            />
            <NoteField
              name="notes"
              label="Notes"
              maxLength={2000}
              placeholder="Anything the farm owner or reviewer should know"
            />
          </SectionCard>

          {record?.status === "approved" && (
            <label className="flex items-start gap-2.5 rounded-xl border border-warning/25 bg-warning-bg/30 p-3 text-[12px] text-foreground">
              <input
                type="checkbox"
                checked={confirmApproved}
                onChange={(e) =>
                  setValue("confirmApprovedEdit", e.target.checked, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                className="mt-0.5 h-4 w-4 accent-primary"
              />
              <span>
                I understand this changes an approved record and the flock&apos;s
                numbers straight away.
                {formState.errors.confirmApprovedEdit && (
                  <span role="alert" className="mt-1 block text-destructive">
                    {formState.errors.confirmApprovedEdit.message}
                  </span>
                )}
              </span>
            </label>
          )}
        </div>

        {/* ── Actions ──────────────────────────────────────────────────── */}
        <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-border bg-background/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:-mx-6 sm:px-6">
          {serverError && (
            <p
              role="alert"
              className="mb-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive"
            >
              {serverError}
            </p>
          )}
          {note && (
            <p className="mb-2 text-[11.5px] text-foreground-subtle">{note}</p>
          )}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => router.push(backHref)}
              className="hidden sm:inline-flex"
            >
              Cancel
            </Button>
            <div className="flex flex-1 justify-end gap-2">
              {actions.map((a) => (
                <Button
                  key={a.intent}
                  type="button"
                  variant={a.primary ? "default" : "outline"}
                  disabled={blocked}
                  onClick={() => run(a.intent)}
                  className="h-11 flex-1 sm:flex-none sm:px-6"
                >
                  {busy ? "Saving…" : a.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </form>
    </FormProvider>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   SMALL PARTS
   ═══════════════════════════════════════════════════════════════════════ */

const CALLOUT_TONES = {
  danger: "border-danger/25 bg-danger-bg/40 text-danger",
  warning: "border-warning/25 bg-warning-bg/40 text-warning",
  info: "border-info/25 bg-info-bg/40 text-info",
} as const;

function Callout({
  tone,
  icon,
  children,
}: {
  tone: keyof typeof CALLOUT_TONES;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex gap-2.5 rounded-xl border px-3.5 py-3 text-[12px]",
        CALLOUT_TONES[tone],
      )}
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0 text-foreground">{children}</div>
    </div>
  );
}

function Notice({
  backHref,
  title,
  body,
}: {
  backHref: string;
  title: string;
  body: string;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
        <p className="text-[13px] font-medium text-foreground">{title}</p>
        <p className="mt-1 text-[11.5px] text-foreground-subtle">{body}</p>
        <Button asChild variant="outline" size="sm" className="mt-5">
          <Link href={backHref}>Back to records</Link>
        </Button>
      </div>
    </div>
  );
}

function FormSkeleton() {
  return (
    <div className="mx-auto max-w-2xl animate-pulse space-y-4 px-4 py-6 sm:px-6">
      <div className="h-5 w-40 rounded bg-muted" />
      <div className="h-24 rounded-2xl bg-muted/60" />
      <div className="h-40 rounded-2xl bg-muted/60" />
      <div className="h-32 rounded-2xl bg-muted/60" />
    </div>
  );
}
