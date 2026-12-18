"use client";

import { Card } from "@/components/ui/card";
import { Egg, Beef, AlertTriangle, CheckCircle2, Ban } from "lucide-react";
import type { TreatmentCourse } from "@/types/health";

interface WithdrawalCardProps {
  treatment: TreatmentCourse;
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function todayIso(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function WithdrawalCard({ treatment }: WithdrawalCardProps) {
  const today = todayIso();

  // Stopped courses still enforce withdrawal per the backend's rule.
  const eggActive =
    treatment.eggWithdrawalEndsOn && treatment.eggWithdrawalEndsOn >= today;
  const meatActive =
    treatment.meatWithdrawalEndsOn && treatment.meatWithdrawalEndsOn >= today;
  const unknownActive =
    treatment.withdrawalUnknown && treatment.status !== "completed";
  const noWithdrawal = treatment.noWithdrawalPeriod;

  const isCurrentlyBlocked = eggActive || meatActive || unknownActive;

  return (
    <Card
      className={`p-5 ${
        isCurrentlyBlocked
          ? "border-orange-200 bg-orange-50/50"
          : "border-emerald-200 bg-emerald-50/30"
      }`}
    >
      <div className="mb-3 flex items-center gap-2">
        {isCurrentlyBlocked ? (
          <AlertTriangle className="h-4 w-4 text-orange-600" />
        ) : (
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        )}
        <h2
          className={`text-sm font-semibold ${
            isCurrentlyBlocked ? "text-orange-900" : "text-emerald-900"
          }`}
        >
          {isCurrentlyBlocked ? "Withdrawal in effect" : "No active withdrawal"}
        </h2>
      </div>

      {noWithdrawal ? (
        <div className="flex items-center gap-2 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>
            The label or vet indicated no withdrawal period for this product.
          </span>
        </div>
      ) : unknownActive ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-orange-900">
            <Ban className="h-4 w-4" />
            <span className="font-medium">
              Withdrawal period is unknown
            </span>
          </div>
          <p className="text-xs text-orange-800">
            Do not sell eggs or meat from this flock until a vet confirms the
            withdrawal period for {treatment.productName}.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {eggActive && (
            <div className="flex items-start gap-2 rounded-lg bg-orange-100/60 p-3">
              <Egg className="mt-0.5 h-4 w-4 shrink-0 text-orange-700" />
              <div>
                <p className="text-sm font-medium text-orange-900">
                  Egg sales blocked until{" "}
                  {formatDate(treatment.eggWithdrawalEndsOn)}
                </p>
                <p className="mt-0.5 text-xs text-orange-700">
                  Do not collect or sell eggs from this flock.
                </p>
              </div>
            </div>
          )}

          {meatActive && (
            <div className="flex items-start gap-2 rounded-lg bg-orange-100/60 p-3">
              <Beef className="mt-0.5 h-4 w-4 shrink-0 text-orange-700" />
              <div>
                <p className="text-sm font-medium text-orange-900">
                  Meat sales blocked until{" "}
                  {formatDate(treatment.meatWithdrawalEndsOn)}
                </p>
                <p className="mt-0.5 text-xs text-orange-700">
                  Do not slaughter or sell birds from this flock.
                </p>
              </div>
            </div>
          )}

          {!eggActive && !meatActive && (
            <div className="flex items-center gap-2 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              <span>All withdrawal periods have ended.</span>
            </div>
          )}
        </div>
      )}

      {treatment.withdrawalSource && (
        <p className="mt-3 border-t pt-2 text-[10px] text-muted-foreground">
          Source: {treatment.withdrawalSource}
        </p>
      )}
    </Card>
  );
}