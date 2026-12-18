"use client";

import { Badge } from "@/components/ui/badge";
import {
  Pill,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Ban,
} from "lucide-react";
import type { TreatmentCourse, TreatmentStatus } from "@/types/health";

const STATUS_CONFIG: Record<
  TreatmentStatus,
  { label: string; className: string; icon: typeof Pill }
> = {
  active: {
    label: "Active",
    className: "bg-purple-100 text-purple-700",
    icon: Clock,
  },
  completed: {
    label: "Completed",
    className: "bg-emerald-100 text-emerald-700",
    icon: CheckCircle2,
  },
  stopped: {
    label: "Stopped",
    className: "bg-slate-100 text-slate-600",
    icon: Ban,
  },
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

interface TreatmentsTabProps {
  treatments: TreatmentCourse[];
}

export function TreatmentsTab({ treatments }: TreatmentsTabProps) {
  if (treatments.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No treatments yet. Add one from the flock's treatment page.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {treatments.map((t) => {
        const config = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.active;
        const Icon = config.icon;
        const hasWithdrawal =
          t.eggWithdrawalEndsOn || t.meatWithdrawalEndsOn || t.withdrawalUnknown;

        return (
          <li key={t.id} className="rounded-lg border p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{t.productName}</p>
                  <Badge className={`${config.className} border-0 gap-1`}>
                    <Icon className="h-2.5 w-2.5" />
                    {config.label}
                  </Badge>
                  {t.isVerified && (
                    <Badge variant="outline" className="text-[10px]">
                      Verified prescriber
                    </Badge>
                  )}
                </div>
                {t.activeIngredient && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t.activeIngredient}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
              <div>
                <p className="font-medium text-muted-foreground">Dates</p>
                <p>
                  {formatDate(t.startDate)} – {formatDate(t.endDate)}
                </p>
              </div>
              <div>
                <p className="font-medium text-muted-foreground">Prescribed by</p>
                <p>
                  {t.prescriberName ?? "—"}{" "}
                  <span className="text-muted-foreground">
                    ({t.prescriberType.replace(/_/g, " ")})
                  </span>
                </p>
              </div>
              {t.dose && (
                <div>
                  <p className="font-medium text-muted-foreground">Dose</p>
                  <p>{t.dose}</p>
                </div>
              )}
            </div>

            {hasWithdrawal && (
              <div className="mt-3 rounded border border-orange-200 bg-orange-50/50 p-2 text-xs">
                <p className="mb-1 flex items-center gap-1 font-semibold text-orange-900">
                  <AlertTriangle className="h-3 w-3" />
                  Withdrawal
                </p>
                {t.withdrawalUnknown ? (
                  <p className="text-orange-800">
                    Unknown — do not sell eggs or meat until confirmed
                  </p>
                ) : (
                  <div className="space-y-0.5 text-orange-800">
                    {t.eggWithdrawalEndsOn && (
                      <p>Eggs blocked until {formatDate(t.eggWithdrawalEndsOn)}</p>
                    )}
                    {t.meatWithdrawalEndsOn && (
                      <p>Meat blocked until {formatDate(t.meatWithdrawalEndsOn)}</p>
                    )}
                  </div>
                )}
                {t.withdrawalSource && (
                  <p className="mt-1 text-[10px] text-orange-600">
                    Source: {t.withdrawalSource}
                  </p>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}