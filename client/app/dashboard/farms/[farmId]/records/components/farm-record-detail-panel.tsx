"use client";

import { 
  X, Calendar, User, Clock, FileText, Activity, Users, 
  AlertTriangle, AlertCircle, Wheat, Droplet, Egg, 
  CheckCircle2, Send, Pencil, Trash2 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RecordStatusBadge } from "@/app/dashboard/farms/[farmId]/flocks/components/records/RecordStatusBadge";
import type { FlockRecord } from "@/types";
import { useFarmRole } from "@/providers/FarmRoleContext";
import { useAuth } from "@/providers/auth-provider";

interface Props {
  record: FlockRecord;
  onClose: () => void;
  onReview: (record: FlockRecord) => void;
  onEdit: (record: FlockRecord) => void;
  onSubmit: (record: FlockRecord) => void;
  onDelete: (record: FlockRecord) => void;
}

export function FarmRecordDetailPanel({ record, onClose, onReview, onEdit, onSubmit, onDelete }: Props) {
  const { role } = useFarmRole();
  const { user } = useAuth();
  const userId = user?.id;
  const isManager = role === "manager" || role === "owner";

  const canEdit = record.submittedById === userId && (record.status === "draft" || record.status === "flagged");
  const canSubmit = record.submittedById === userId && record.status === "draft";
  const canDelete = role === "owner" || (record.submittedById === userId && record.status === "draft");
  const canReview = isManager && record.status === "submitted";

  return (
    <div className="flex h-full w-[400px] flex-col border-l bg-card shrink-0 shadow-xl z-10">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2">
            <FileText className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">Record Details</h2>
            <p className="text-[11px] text-muted-foreground">Day {record.liveBirdsAfterRecord || 0}</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Identity */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <RecordStatusBadge status={record.status} />
            <span className="text-xs text-muted-foreground">{new Date(record.recordDate).toLocaleDateString()}</span>
          </div>
          <div className="rounded-lg bg-muted/30 p-3 text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Flock</span>
              <span className="font-medium">{record.flock?.name || "Unknown"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">House</span>
              <span className="font-medium">{record.flock?.house?.name || "Unknown"}</span>
            </div>
          </div>
        </div>

        {/* Metrics (From your dialog, adapted for sidebar width) */}
        <div>
          <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" /> Key Metrics
          </h4>
          <div className="grid grid-cols-2 gap-2">
            <MetricCard icon={Users} label="Live Birds" value={record.liveBirdsAfterRecord?.toLocaleString() || "—"} />
            <MetricCard icon={AlertTriangle} label="Mortality" value={record.mortalityCount || 0} highlight={record.mortalityCount > 0} color="rose" />
            <MetricCard icon={AlertCircle} label="Sick" value={record.sickCount || 0} highlight={record.sickCount > 0} color="amber" />
            <MetricCard icon={Wheat} label="Feed" value={`${record.feedConsumedKg || 0} kg`} />
            <MetricCard icon={Droplet} label="Water" value={record.waterConsumedLitres ? `${record.waterConsumedLitres} L` : "—"} />
            {record.eggCollection && (
              <MetricCard icon={Egg} label="Eggs" value={record.eggCollection.totalEggs.toLocaleString()} />
            )}
          </div>
        </div>

        {/* Notes */}
        {record.notes && (
          <div>
            <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" /> Notes
            </h4>
            <div className="rounded-lg bg-muted/20 p-3 text-sm text-muted-foreground whitespace-pre-wrap">
              {record.notes}
            </div>
          </div>
        )}

        {/* Audit Trail */}
        <div>
          <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" /> Audit Trail
          </h4>
          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-2">
              <User className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="font-medium">Created by {record.createdBy?.fullName}</p>
                <p className="text-xs text-muted-foreground">{new Date(record.createdAt).toLocaleString()}</p>
              </div>
            </div>
            {record.reviewedBy && (
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-success mt-0.5" />
                <div>
                  <p className="font-medium">Reviewed by {record.reviewedBy.fullName}</p>
                  <p className="text-xs text-muted-foreground">{new Date(record.reviewedAt!).toLocaleString()}</p>
                  {record.reviewNote && <p className="text-xs text-muted-foreground mt-1 italic">"{record.reviewNote}"</p>}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sticky Actions Footer */}
      <div className="border-t p-4 bg-card">
        <div className="flex flex-wrap gap-2">
          {canReview && (
            <Button className="w-full gap-2" onClick={() => onReview(record)}>
              <CheckCircle2 className="h-4 w-4" /> Review Record
            </Button>
          )}
          {canSubmit && (
            <Button variant="default" className="flex-1 gap-2" onClick={() => onSubmit(record)}>
              <Send className="h-4 w-4" /> Submit
            </Button>
          )}
          {canEdit && (
            <Button variant="outline" className="flex-1 gap-2" onClick={() => onEdit(record)}>
              <Pencil className="h-4 w-4" /> Edit
            </Button>
          )}
          {canDelete && (
            <Button variant="destructive" size="icon" onClick={() => onDelete(record)} title="Delete">
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
        {!canReview && !canSubmit && !canEdit && !canDelete && (
          <p className="text-xs text-center text-muted-foreground">No actions available for your role.</p>
        )}
      </div>
    </div>
  );
}

// Simplified MetricCard for the sidebar
function MetricCard({ icon: Icon, label, value, highlight, color = "default" }: any) {
  return (
    <div className={`rounded-lg border p-3 ${highlight ? 'bg-rose-50 border-rose-200' : 'bg-card'}`}>
      <div className="flex items-center gap-1.5 mb-1 text-muted-foreground">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        <span className="text-[10px] uppercase font-bold tracking-wider">{label}</span>
      </div>
      <p className={`text-sm font-semibold ${highlight ? 'text-rose-600' : 'text-foreground'}`}>{value}</p>
    </div>
  );
}