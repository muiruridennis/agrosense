// app/dashboard/farms/[farmId]/flocks/components/records/form/ConsumptionSection.tsx
//
// "From stock": which inventory items (feed, supplements) were used today and
// how much. Nothing is deducted while the record is a draft or waiting for
// review — stock is deducted, and the cost booked to this flock, when the
// record is APPROVED.
"use client";

import { useMemo } from "react";
import { Boxes, Plus, Trash2 } from "lucide-react";
import {
  useController,
  useFieldArray,
  useFormContext,
  useWatch,
} from "react-hook-form";

import { Button } from "@/components/ui/button";
import { formatDay } from "@/lib/flock-records/dates";
import {
  FEED_CATEGORY,
  feedLinesTotal,
  hasFeedLines,
  parseDecimal,
  type ConsumptionLineValues,
  type RecordFormValues,
  type StockItemInfo,
} from "@/lib/flock-records/form";
import { cn } from "@/lib/utils";
import { DecimalField, FieldShell, SectionCard, type FieldName } from "./fields";

export interface StockOption {
  id: string;
  name: string;
  category: string;
  unit: string;
  /** Quantity on hand, in `unit`. null = unknown (item no longer listed). */
  onHand: number | null;
  active: boolean;
}

interface Props {
  options: StockOption[];
  loading: boolean;
  /** Lines from the flock's most recent record, for a one-tap "same as last". */
  last: { date: string; lines: ConsumptionLineValues[] } | null;
  /** Editing an approved record: changes re-post stock and cost. */
  approved: boolean;
}

const fmt = (n: number) =>
  n.toLocaleString(undefined, { maximumFractionDigits: 3 });

export function ConsumptionSection({ options, loading, last, approved }: Props) {
  const { control } = useFormContext<RecordFormValues>();
  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "consumptions",
  });
  const lines = (useWatch({ control, name: "consumptions" }) ??
    []) as ConsumptionLineValues[];

  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);
  const itemInfo = useMemo(
    () =>
      new Map<string, StockItemInfo>(
        options.map((o) => [
          o.id,
          { name: o.name, category: o.category, unit: o.unit, isActive: o.active },
        ]),
      ),
    [options],
  );

  const usable = options.filter((o) => o.active);
  const feedTotal = feedLinesTotal(lines, itemInfo);
  const hasFeed = hasFeedLines(lines, itemInfo);
  const chosen = new Set(lines.map((l) => l.itemId).filter(Boolean));

  // "Same as last record" is only offered while empty, and only for items
  // that can still be used.
  const lastUsable = last?.lines.filter((l) => byId.get(l.itemId)?.active) ?? [];
  const showSameAsLast = lines.length === 0 && lastUsable.length > 0 && last;

  return (
    <SectionCard
      id="section-stock"
      title="From stock"
      description="Feed and supplements used today. Stock is deducted when the record is approved."
      aside={
        usable.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1 text-[11.5px]"
            onClick={() => append({ itemId: "", quantity: "", notes: "" })}
          >
            <Plus className="h-3.5 w-3.5" /> Add item
          </Button>
        )
      }
    >
      {approved && lines.length > 0 && (
        <p className="rounded-lg bg-warning-bg/40 px-3 py-2 text-[11.5px] text-foreground">
          This record is already approved. Changing these lines reverses the
          earlier deduction and cost and posts the new ones.
        </p>
      )}

      {loading ? (
        <div className="h-10 animate-pulse rounded-md bg-muted/60" />
      ) : usable.length === 0 && lines.length === 0 ? (
        <div className="flex items-start gap-3 rounded-xl border border-dashed border-border px-3.5 py-3 text-[12px] text-foreground-subtle">
          <Boxes className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            No feed or supplement items in your inventory yet. Add them under
            Inventory to track stock levels and see feed cost for this flock.
            You can still type the feed used above.
          </p>
        </div>
      ) : (
        <>
          {showSameAsLast && (
            <button
              type="button"
              onClick={() => replace(lastUsable)}
              className="w-full rounded-xl border border-dashed border-primary/40 bg-primary/5 px-3.5 py-2.5 text-left text-[12px] text-primary hover:bg-primary/10"
            >
              <span className="font-semibold">
                Same as {formatDay(last.date)}
              </span>
              <span className="ml-2 text-foreground-subtle">
                {lastUsable
                  .map((l) => {
                    const o = byId.get(l.itemId);
                    return `${o?.name ?? "Item"} ${l.quantity} ${o?.unit ?? ""}`.trim();
                  })
                  .join(" · ")}
              </span>
            </button>
          )}

          {fields.length === 0 && !showSameAsLast && (
            <p className="text-[11.5px] text-foreground-subtle">
              Nothing from stock on this record. Add the feed or supplement
              used to track stock and cost.
            </p>
          )}

          <ul className="space-y-3">
            {fields.map((field, index) => (
              <ConsumptionRow
                key={field.id}
                index={index}
                options={options}
                chosen={chosen}
                onRemove={() => remove(index)}
              />
            ))}
          </ul>

          {hasFeed && (
            <p className="flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 px-3 py-2.5 text-[12.5px]">
              <span className="font-medium text-primary">Feed from stock</span>
              <span className="font-semibold tabular-nums text-foreground">
                {fmt(feedTotal)} kg
              </span>
            </p>
          )}
        </>
      )}
    </SectionCard>
  );
}

/* ── One line ─────────────────────────────────────────────────────────── */

function ConsumptionRow({
  index,
  options,
  chosen,
  onRemove,
}: {
  index: number;
  options: StockOption[];
  chosen: Set<string>;
  onRemove: () => void;
}) {
  const { control } = useFormContext<RecordFormValues>();
  const itemName = `consumptions.${index}.itemId` as const;
  const qtyName = `consumptions.${index}.quantity` as FieldName;

  const { field, fieldState } = useController({ name: itemName, control });
  const quantity = useWatch({ control, name: `consumptions.${index}.quantity` });

  const selected = options.find((o) => o.id === field.value);
  const qty = parseDecimal(quantity ?? "");
  const short =
    selected?.onHand != null && qty !== null && !Number.isNaN(qty) && qty > selected.onHand;

  const feed = options.filter((o) => o.category === FEED_CATEGORY);
  const supplements = options.filter((o) => o.category !== FEED_CATEGORY);

  const optionEl = (o: StockOption) => {
    const takenElsewhere = chosen.has(o.id) && o.id !== field.value;
    return (
      <option key={o.id} value={o.id} disabled={takenElsewhere || !o.active}>
        {o.name}
        {o.onHand !== null ? ` · ${fmt(o.onHand)} ${o.unit} in stock` : ""}
        {!o.active ? " (inactive)" : ""}
      </option>
    );
  };

  const selectId = `consumption-item-${index}`;

  return (
    <li className="space-y-1.5 rounded-xl border border-border p-3">
      <div className="grid grid-cols-[1fr_120px_auto] items-start gap-2">
        <FieldShell
          id={selectId}
          label={`Item ${index + 1}`}
          hideLabel
          error={fieldState.error?.message}
        >
          <select
            id={selectId}
            ref={field.ref}
            name={field.name}
            value={field.value ?? ""}
            onChange={(e) => field.onChange(e.target.value)}
            onBlur={field.onBlur}
            aria-invalid={!!fieldState.error}
            className={cn(
              "h-10 w-full rounded-md border border-input bg-background px-2.5 text-[13px]",
              fieldState.error && "border-destructive/60",
            )}
          >
            <option value="">Choose an item…</option>
            {feed.length > 0 && <optgroup label="Feed">{feed.map(optionEl)}</optgroup>}
            {supplements.length > 0 && (
              <optgroup label="Supplements">{supplements.map(optionEl)}</optgroup>
            )}
          </select>
        </FieldShell>

        <DecimalField
          name={qtyName}
          label={`Quantity used for item ${index + 1}`}
          hideLabel
          unit={selected?.unit}
          placeholder="0"
        />

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-10 w-10 text-foreground-subtle hover:text-destructive"
          aria-label={`Remove item ${index + 1}`}
          onClick={onRemove}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      {short && selected && (
        <p className="text-[11.5px] text-warning">
          Only {fmt(selected.onHand ?? 0)} {selected.unit} of {selected.name} in
          stock. You can save this, but it can&apos;t be approved until the
          stock is recorded.
        </p>
      )}
    </li>
  );
}