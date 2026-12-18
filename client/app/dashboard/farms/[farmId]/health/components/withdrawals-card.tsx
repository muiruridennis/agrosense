"use client";

import { Card } from "@/components/ui/card";
import { EmptyState } from "./empty-state";
import { Pill } from "lucide-react";
import type { FlockWithdrawalStatus } from "@/types/health";

interface WithdrawalsCardProps {
  withdrawals: FlockWithdrawalStatus[];
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

export function WithdrawalsCard({ withdrawals }: WithdrawalsCardProps) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Active withdrawals</h2>
        <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-orange-700">
          Food safety
        </span>
      </div>

      {withdrawals.length === 0 ? (
        <EmptyState
          icon={Pill}
          title="No withdrawal periods"
          description="No flocks are currently blocked from sales."
        />
      ) : (
        <div className="space-y-3">
          {withdrawals.map((w) => (
            <div
              key={w.flockId}
              className="rounded-lg border border-orange-200 bg-orange-50/50 p-3"
            >
              <p className="text-sm font-semibold text-orange-900">
                {w.flockName}
              </p>
              {w.houseName && (
                <p className="text-[11px] text-orange-700">{w.houseName}</p>
              )}
              <div className="mt-2 space-y-1 text-[11px]">
                {w.eggsBlockedUntil && (
                  <div className="flex justify-between">
                    <span className="text-orange-700">Eggs blocked until</span>
                    <span className="font-semibold text-orange-900">
                      {formatDate(w.eggsBlockedUntil)}
                    </span>
                  </div>
                )}
                {w.meatBlockedUntil && (
                  <div className="flex justify-between">
                    <span className="text-orange-700">Meat blocked until</span>
                    <span className="font-semibold text-orange-900">
                      {formatDate(w.meatBlockedUntil)}
                    </span>
                  </div>
                )}
                {w.hasUnknownWithdrawal && (
                  <div className="mt-1 rounded bg-orange-100 px-2 py-1 text-[10px] font-medium text-orange-800">
                    ⚠ Withdrawal period unknown — do not sell
                  </div>
                )}
              </div>
              <p className="mt-2 text-[10px] text-orange-600">
                {w.treatments.length} active treatment
                {w.treatments.length === 1 ? "" : "s"}
              </p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}