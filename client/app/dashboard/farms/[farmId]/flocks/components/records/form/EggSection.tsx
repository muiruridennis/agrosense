// app/dashboard/farms/[farmId]/flocks/components/records/form/EggSection.tsx
"use client";

import { useState } from "react";
import { Egg } from "lucide-react";
import { useFormContext, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  EGG_SESSIONS,
  TRAY_SIZE,
  emptySession,
  formatTrays,
  sessionEggs,
  sessionFromEggs,
  sessionIsFilled,
  totalEggs,
  type EggEntryMode,
  type RecordFormValues,
} from "@/lib/flock-records/form";
import { SectionCard, Segmented, WholeField, type FieldName } from "./fields";

interface Props {
  /** Eggs are expected today (laying flock in its production stage). */
  required: boolean;
}

export function EggSection({ required }: Props) {
  const { control, getValues, setValue, formState } =
    useFormContext<RecordFormValues>();

  const values = useWatch({ control }) as RecordFormValues;
  const mode = values.eggEntryMode;
  const noEggs = values.noEggs;
  const total = totalEggs(values);

  // Optional sections start collapsed unless there is data to show.
  const [open, setOpen] = useState(() => {
    const v = getValues();
    return (
      required ||
      v.noEggs ||
      EGG_SESSIONS.some(({ key }) => sessionIsFilled(v.eggs[key], v.eggEntryMode))
    );
  });

  const rootError = formState.errors.eggs?.root?.message;

  /** Carry entered numbers across when switching trays ↔ plain count. */
  const switchMode = (next: EggEntryMode) => {
    if (next === mode) return;
    for (const { key } of EGG_SESSIONS) {
      const n = sessionEggs(getValues(`eggs.${key}`), mode);
      setValue(`eggs.${key}`, n === null ? emptySession() : sessionFromEggs(n), {
        shouldDirty: true,
      });
    }
    setValue("eggEntryMode", next, { shouldDirty: true });
  };

  const toggleNoEggs = (checked: boolean) => {
    setValue("noEggs", checked, { shouldDirty: true, shouldValidate: true });
    if (checked) {
      for (const { key } of EGG_SESSIONS) {
        setValue(`eggs.${key}`, emptySession(), { shouldDirty: true });
      }
    }
  };

  if (!open) {
    return (
      <SectionCard
        id="section-eggs"
        title="Eggs"
        description="Optional until this flock starts laying."
        aside={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-[11.5px]"
            onClick={() => setOpen(true)}
          >
            Add egg collection
          </Button>
        }
      >
        <p className="text-[11.5px] text-foreground-subtle">
          Nothing recorded. Add it once birds are laying.
        </p>
      </SectionCard>
    );
  }

  return (
    <SectionCard
      id="section-eggs"
      title="Eggs"
      description={
        required
          ? "Enter each collection. A full tray is 30 eggs."
          : "Optional — enter each collection. A full tray is 30 eggs."
      }
      aside={
        <Segmented
          label="Count eggs by"
          value={mode}
          onChange={switchMode}
          options={[
            { value: "trays", label: "Trays" },
            { value: "count", label: "Eggs" },
          ]}
        />
      }
    >
      <label className="flex items-center gap-2 text-[12px] text-foreground">
        <input
          type="checkbox"
          checked={noEggs}
          onChange={(e) => toggleNoEggs(e.target.checked)}
          className="h-4 w-4 accent-primary"
        />
        No eggs collected today
      </label>

      {!noEggs && (
        <div className="space-y-3">
          {EGG_SESSIONS.map(({ key, label }) => {
            const session = values.eggs[key];
            const subtotal = sessionEggs(session, mode);
            return (
              <div
                key={key}
                className="grid grid-cols-[84px_1fr_auto] items-end gap-3"
              >
                <span className="pb-2.5 text-[12px] font-medium text-foreground">
                  {label}
                </span>
                {mode === "trays" ? (
                  <div className="grid grid-cols-2 gap-2">
                    <WholeField
                      name={`eggs.${key}.trays` as FieldName}
                      label="Trays"
                    />
                    <WholeField
                      name={`eggs.${key}.loose` as FieldName}
                      label="Loose eggs"
                    />
                  </div>
                ) : (
                  <WholeField
                    name={`eggs.${key}.count` as FieldName}
                    label="Eggs"
                  />
                )}
                <span className="min-w-[64px] pb-2.5 text-right text-[11.5px] tabular-nums text-foreground-subtle">
                  {subtotal === null ? "—" : `${subtotal.toLocaleString()} eggs`}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 px-3 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-primary">
          <Egg className="h-3.5 w-3.5" />
          Total
        </span>
        <span className="text-right text-[12.5px] tabular-nums text-foreground">
          <span className="font-semibold">{total.toLocaleString()} eggs</span>
          <span className="ml-2 text-foreground-subtle">
            {total > 0 ? `${formatTrays(total)} of ${TRAY_SIZE}` : ""}
          </span>
        </span>
      </div>

      {rootError && (
        <p role="alert" className="text-[11.5px] text-destructive">
          {rootError}
        </p>
      )}
    </SectionCard>
  );
}