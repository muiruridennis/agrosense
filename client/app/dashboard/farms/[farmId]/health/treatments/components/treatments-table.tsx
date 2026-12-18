"use client";

import { useRouter } from "next/navigation";
import { ChevronRight, User, Calendar } from "lucide-react";
import { TreatmentStatusBadge } from "./treatment-status-badge";
import { WithdrawalBadge } from "./withdrawal-badge";
import type { TreatmentCourse } from "@/types/health";

interface TreatmentsTableProps {
  treatments: TreatmentCourse[];
  farmId: string;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function TreatmentsTable({ treatments, farmId }: TreatmentsTableProps) {
  const router = useRouter();

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead className="border-b bg-muted/30 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <tr>
            <th className="px-4 py-3 text-left">Treatment</th>
            <th className="px-4 py-3 text-left">Flock</th>
            <th className="px-4 py-3 text-left">Dates</th>
            <th className="px-4 py-3 text-left">Prescriber</th>
            <th className="px-4 py-3 text-left">Status</th>
            <th className="px-4 py-3 text-left">Withdrawal</th>
            <th className="w-8" />
          </tr>
        </thead>
        <tbody>
          {treatments.map((t) => (
            <tr
              key={t.id}
              onClick={() =>
                router.push(
                  `/dashboard/farms/${farmId}/health/treatments/${t.id}`,
                )
              }
              className="group cursor-pointer border-b last:border-b-0 hover:bg-muted/40"
            >
              <td className="px-4 py-3">
                <p className="font-medium leading-tight">{t.productName}</p>
                {t.activeIngredient && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t.activeIngredient}
                  </p>
                )}
              </td>
              <td className="px-4 py-3">
                <p className="text-xs font-medium">
                  {t.flock?.displayName ?? t.flock?.name ?? t.flockId.slice(0, 8)}
                </p>
                {t.flock?.house?.name && (
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {t.flock.house.name}
                  </p>
                )}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  <span>
                    {formatDate(t.startDate)}
                    {t.endDate && ` – ${formatDate(t.endDate)}`}
                  </span>
                </div>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1.5 text-xs">
                  <User className="h-3 w-3 text-muted-foreground" />
                  <span>{t.prescriberName ?? "—"}</span>
                </div>
                <p className="mt-0.5 text-[10px] capitalize text-muted-foreground">
                  {t.prescriberType.replace(/_/g, " ")}
                </p>
              </td>
              <td className="px-4 py-3">
                <TreatmentStatusBadge status={t.status} />
              </td>
              <td className="px-4 py-3">
                <WithdrawalBadge treatment={t} />
              </td>
              <td className="pr-4">
                <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}