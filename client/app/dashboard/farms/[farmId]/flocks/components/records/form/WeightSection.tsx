"use client";

import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  computedAverageKg,
  type RecordFormValues,
  type WeightMode,
} from "@/lib/flock-records/form";
import {
  DecimalField,
  NoteField,
  SectionCard,
  Segmented,
  WholeField,
} from "./fields";

interface Props {
  /** An existing weigh-in can be changed but not removed. */
  locked: boolean;
}

export function WeightSection({ locked }: Props) {
  const { control, getValues, setValue, formState } =
    useFormContext<RecordFormValues>();

  const values = useWatch({ control }) as RecordFormValues;
  const mode = values.weightMode;
  const average = computedAverageKg(values);

  const [open, setOpen] = useState(() => locked || getValues().weightMode !== "none");

  const modeError = formState.errors.weightMode?.message;

  const start = () => {
    setValue("weightMode", "sample", { shouldDirty: true });
    setOpen(true);
  };

  const remove = () => {
    setValue("weightMode", "none", { shouldDirty: true });
    setValue("averageWeightKg", "");
    setValue("totalSampleWeightKg", "");
    setValue("sampleSize", "");
    setValue("weightNotes", "");
    setOpen(false);
  };

  if (!open || mode === "none") {
    return (
      <SectionCard
        id="section-weight"
        title="Weigh-in"
        description="Optional. Birds are usually weighed weekly, not daily."
        aside={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-[11.5px]"
            onClick={start}
          >
            Add weigh-in
          </Button>
        }
      >
        <p className="text-[11.5px] text-foreground-subtle">
          No weigh-in on this record.
        </p>
      </SectionCard>
    );
  }

  return (
    <SectionCard
      id="section-weight"
      title="Weigh-in"
      description="Weigh a group of birds together, or enter the average if you already know it."
      aside={
        !locked && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-[11.5px] text-foreground-subtle"
            onClick={remove}
          >
            Remove
          </Button>
        )
      }
    >
      <Segmented<WeightMode>
        label="Weigh-in method"
        value={mode}
        onChange={(next) => setValue("weightMode", next, { shouldDirty: true })}
        options={[
          { value: "sample", label: "Weigh a sample" },
          { value: "average", label: "Enter average" },
        ]}
      />

      {mode === "sample" ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DecimalField
              name="totalSampleWeightKg"
              label="Total weight"
              unit="kg"
              placeholder="0.0"
            />
            <WholeField name="sampleSize" label="Birds weighed" />
          </div>
          <p className="rounded-lg bg-muted/40 px-3 py-2 text-[12px] tabular-nums text-foreground">
            {average === null ? (
              <span className="text-foreground-subtle">
                Average weight appears here.
              </span>
            ) : (
              <>
                Average:{" "}
                <span className="font-semibold">
                  {average.toFixed(2)} kg
                </span>{" "}
                per bird
              </>
            )}
          </p>
        </div>
      ) : (
        <DecimalField
          name="averageWeightKg"
          label="Average weight"
          unit="kg"
          placeholder="0.00"
        />
      )}

      <NoteField
        name="weightNotes"
        label="Weigh-in notes (optional)"
        maxLength={500}
        rows={2}
      />

      {modeError && (
        <p role="alert" className="text-[11.5px] text-destructive">
          {modeError}
        </p>
      )}
    </SectionCard>
  );
}