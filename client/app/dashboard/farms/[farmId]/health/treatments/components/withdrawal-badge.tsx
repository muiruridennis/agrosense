import { AlertTriangle, Egg, Beef } from "lucide-react";
import type { TreatmentCourse } from "@/types/health";

function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

function todayIso(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function WithdrawalBadge({ treatment }: { treatment: TreatmentCourse }) {
  if (treatment.status === "stopped" || treatment.status === "completed") {
    return null;
  }

  const today = todayIso();

  if (treatment.withdrawalUnknown) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-700">
        <AlertTriangle className="h-2.5 w-2.5" />
        Withdrawal unknown
      </span>
    );
  }

  const eggActive =
    treatment.eggWithdrawalEndsOn && treatment.eggWithdrawalEndsOn >= today;
  const meatActive =
    treatment.meatWithdrawalEndsOn && treatment.meatWithdrawalEndsOn >= today;

  if (!eggActive && !meatActive) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {eggActive && (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
          <Egg className="h-2.5 w-2.5" />
          Eggs until {formatDate(treatment.eggWithdrawalEndsOn)}
        </span>
      )}
      {meatActive && (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
          <Beef className="h-2.5 w-2.5" />
          Meat until {formatDate(treatment.meatWithdrawalEndsOn)}
        </span>
      )}
    </div>
  );
}