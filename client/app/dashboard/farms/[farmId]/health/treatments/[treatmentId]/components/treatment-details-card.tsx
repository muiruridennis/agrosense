"use client";

import { Card } from "@/components/ui/card";
import {
  Pill,
  User,
  Calendar,
  Bird,
  Stethoscope,
  AlertCircle,
} from "lucide-react";
import type { TreatmentCourse } from "@/types/health";

interface TreatmentDetailsCardProps {
  treatment: TreatmentCourse;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function TreatmentDetailsCard({ treatment }: TreatmentDetailsCardProps) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center gap-2">
        <Pill className="h-4 w-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold">Treatment details</h2>
      </div>

      <dl className="space-y-3 text-sm">
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Product
          </dt>
          <dd className="mt-0.5 font-medium">{treatment.productName}</dd>
          {treatment.activeIngredient && (
            <dd className="text-xs text-muted-foreground">
              {treatment.activeIngredient}
            </dd>
          )}
        </div>

        {treatment.dose && (
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Dose
            </dt>
            <dd className="mt-0.5">{treatment.dose}</dd>
          </div>
        )}

        <div>
          <dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Route
          </dt>
          <dd className="mt-0.5 capitalize">
            {treatment.route.replace(/_/g, " ")}
          </dd>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <Calendar className="h-3 w-3" />
              Started
            </dt>
            <dd className="mt-0.5">{formatDate(treatment.startDate)}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <Calendar className="h-3 w-3" />
              Ends
            </dt>
            <dd className="mt-0.5">{formatDate(treatment.endDate)}</dd>
          </div>
        </div>

        {treatment.birdsTreated != null && (
          <div>
            <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <Bird className="h-3 w-3" />
              Birds treated
            </dt>
            <dd className="mt-0.5">{treatment.birdsTreated.toLocaleString()}</dd>
          </div>
        )}

        <div>
          <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <Stethoscope className="h-3 w-3" />
            Prescribed by
          </dt>
          <dd className="mt-0.5">
            {treatment.prescriberName ?? "—"}
            <span className="ml-1.5 text-xs capitalize text-muted-foreground">
              ({treatment.prescriberType.replace(/_/g, " ")})
            </span>
          </dd>
          {treatment.isVerified && (
            <dd className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              ✓ Verified prescriber
            </dd>
          )}
        </div>

        {treatment.notes && (
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Notes
            </dt>
            <dd className="mt-0.5 whitespace-pre-wrap text-sm text-muted-foreground">
              {treatment.notes}
            </dd>
          </div>
        )}

        {treatment.status === "stopped" && treatment.stoppedReason && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
            <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-700">
              <AlertCircle className="h-3 w-3" />
              Stopped reason
            </dt>
            <dd className="mt-1 text-sm text-rose-900">
              {treatment.stoppedReason}
            </dd>
          </div>
        )}

        {treatment.status === "completed" && treatment.outcome && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              Outcome
            </dt>
            <dd className="mt-1 text-sm text-emerald-900">
              {treatment.outcome}
            </dd>
          </div>
        )}
      </dl>
    </Card>
  );
}