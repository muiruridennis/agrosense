import { ChevronRight, FileEdit, FileWarning, CheckCircle2, Send } from "lucide-react";
import type { StatusCounts } from "@/types/flock-records";
import type { RecordStatus } from "@/types/flock-records";

interface StatCardsProps {
  counts: StatusCounts;
  onFilter: (status: RecordStatus | "all") => void;
}

export function StatCards({ counts, onFilter }: StatCardsProps) {
  const cards = [
    {
      status: "submitted" as RecordStatus,
      label: "Submitted",
      count: counts.submitted,
      sub: "awaiting review",
      icon: Send,
      color: "text-blue-600",
      bg: "bg-blue-50/50",
    },
    {
      status: "approved" as RecordStatus,
      label: "Approved",
      count: counts.approved,
      sub: "this period",
      icon: CheckCircle2,
      color: "text-green-600",
      bg: "bg-green-50/50",
    },
    {
      status: "flagged" as RecordStatus,
      label: "Rejected",
      count: counts.flagged,
      sub: "this period",
      icon: FileWarning,
      color: "text-rose-600",
      bg: "bg-rose-50/50",
    },
    {
      status: "draft" as RecordStatus,
      label: "Draft",
      count: counts.draft,
      sub: "not submitted",
      icon: FileEdit,
      color: "text-slate-600",
      bg: "bg-slate-50/50",
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-4 mb-6">
      {cards.map((card) => (
        <button
          key={card.status}
          onClick={() => onFilter(card.status)}
          className="flex flex-col text-left p-4 rounded-xl border bg-card hover:border-primary/50 transition-colors group"
        >
          <div className="flex items-center justify-between w-full mb-2">
            <div className={`p-1.5 rounded-md ${card.bg}`}>
              <card.icon className={`w-4 h-4 ${card.color}`} />
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium">{card.label}</p>
            <p className="text-2xl font-bold">{card.count}</p>
            <p className="text-xs text-muted-foreground">{card.sub}</p>
          </div>
        </button>
      ))}
    </div>
  );
}