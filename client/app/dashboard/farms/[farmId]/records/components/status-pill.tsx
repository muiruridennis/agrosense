import { Badge } from "@/components/ui/badge";
import type { RecordStatus } from "@/types/flock-records";

const STATUS_MAP: Record<RecordStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-slate-100 text-slate-700 border-slate-200" },
  submitted: { label: "Submitted", className: "bg-blue-100 text-blue-700 border-blue-200" },
  approved: { label: "Approved", className: "bg-green-100 text-green-700 border-green-200" },
  flagged: { label: "Rejected", className: "bg-rose-100 text-rose-700 border-rose-200" },
};

export function StatusPill({ status }: { status: RecordStatus }) {
  const config = STATUS_MAP[status] || STATUS_MAP.draft;
  return (
    <Badge variant="outline" className={`${config.className} font-medium`}>
      {config.label}
    </Badge>
  );
}