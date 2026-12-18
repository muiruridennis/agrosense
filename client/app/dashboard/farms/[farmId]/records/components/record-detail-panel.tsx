import { X, Egg, Wheat, Droplets, Skull, Scissors, Thermometer, Activity, Stethoscope, FileText, CheckCircle2 } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { StatusPill } from "./status-pill";
import type { FarmFlockRecord } from "@/types/flock-records";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}
function initials(name: string) {
  return name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase();
}

export function RecordDetailPanel({ record, onClose }: { record: FarmFlockRecord; onClose: () => void }) {
  return (
    <div className="w-[400px] border-l bg-card h-full flex flex-col shrink-0 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-card z-10">
        <h2 className="font-semibold text-lg">Record Details</h2>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 text-muted-foreground">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="p-5 space-y-6">
        <StatusPill status={record.status} />

        {/* Identity */}
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-muted rounded-md"><Activity className="w-4 h-4 text-muted-foreground" /></div>
            <div>
              <p className="font-medium text-sm">{record.flock.displayName || record.flock.name}</p>
              <p className="text-xs text-muted-foreground capitalize">{record.flock.type} · {record.flock.status}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="p-2 bg-muted rounded-md"><FileText className="w-4 h-4 text-muted-foreground" /></div>
            <div>
              <p className="font-medium text-sm">{record.flock.house.name}</p>
              <p className="text-xs text-muted-foreground">House</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="p-2 bg-muted rounded-md"><CheckCircle2 className="w-4 h-4 text-muted-foreground" /></div>
            <div>
              <p className="font-medium text-sm">{formatDate(record.recordDate)}</p>
              <p className="text-xs text-muted-foreground">Record date</p>
            </div>
          </div>
        </div>

        <hr />

        {/* Summary */}
        <div>
          <h3 className="font-semibold text-sm mb-3">Record Summary</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground flex items-center gap-2"><Egg className="w-4 h-4"/> Total eggs</span>
              <span className="font-medium text-right">
                {record.eggCollection?.totalEggs.toLocaleString() || "0"}
                {record.eggCollection && (
                  <span className="block text-[11px] text-muted-foreground font-normal">
                    = {record.eggCollection.trayBreakdown.display}
                  </span>
                )}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground flex items-center gap-2"><Wheat className="w-4 h-4"/> Feed consumed</span>
              <span className="font-medium text-right">
                {record.feedConsumedKg} kg
                {record.feedType && <span className="block text-[11px] text-muted-foreground font-normal">{record.feedType}</span>}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground flex items-center gap-2"><Droplets className="w-4 h-4"/> Water consumed</span>
              <span className="font-medium">{record.waterConsumedLitres ? `${record.waterConsumedLitres} L` : "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground flex items-center gap-2"><Skull className="w-4 h-4"/> Mortality</span>
              <span className="font-medium">{record.mortalityCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground flex items-center gap-2"><Scissors className="w-4 h-4"/> Culling</span>
              <span className="font-medium">{record.cullingCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground flex items-center gap-2"><Stethoscope className="w-4 h-4"/> Sick birds</span>
              <span className="font-medium">{record.sickCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground flex items-center gap-2"><Thermometer className="w-4 h-4"/> House temp</span>
              <span className="font-medium">{record.houseTemperatureCelsius ? `${record.houseTemperatureCelsius} °C` : "-"}</span>
            </div>
          </div>
        </div>

        <hr />

        {/* Notes */}
        {(record.healthNotes || record.notes) && (
          <div>
            <h3 className="font-semibold text-sm mb-3">Notes & Observations</h3>
            <div className="space-y-4 text-sm">
              {record.healthNotes && (
                <div className="flex gap-2">
                  <Stethoscope className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-xs mb-1">Health notes</p>
                    <p className="text-muted-foreground text-xs leading-relaxed">{record.healthNotes}</p>
                  </div>
                </div>
              )}
              {record.notes && (
                <div className="flex gap-2">
                  <FileText className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-xs mb-1">General notes</p>
                    <p className="text-muted-foreground text-xs leading-relaxed">{record.notes}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <hr />

        {/* Audit Trail */}
        <div className="space-y-4">
          <h3 className="font-semibold text-sm">Audit Trail</h3>
          
          <div className="flex gap-3">
            <Avatar className="w-8 h-8"><AvatarFallback className="text-xs bg-slate-200">{initials(record.createdBy?.fullName || "?")}</AvatarFallback></Avatar>
            <div>
              <p className="text-sm font-medium">{record.createdBy?.fullName}</p>
              <p className="text-xs text-muted-foreground">Worker · {formatDate(record.createdAt)} {formatTime(record.createdAt)}</p>
            </div>
          </div>

          {record.submittedBy && (
            <div className="flex gap-3">
              <Avatar className="w-8 h-8"><AvatarFallback className="text-xs bg-slate-200">{initials(record.submittedBy.fullName)}</AvatarFallback></Avatar>
              <div>
                <p className="text-sm font-medium">{record.submittedBy.fullName}</p>
                <p className="text-xs text-muted-foreground">Worker · {formatDate(record.submittedAt!)} {formatTime(record.submittedAt!)}</p>
              </div>
            </div>
          )}

          {record.reviewedBy && (
            <div className="flex gap-3">
              <Avatar className="w-8 h-8"><AvatarFallback className="text-xs bg-slate-800 text-white">{initials(record.reviewedBy.fullName)}</AvatarFallback></Avatar>
              <div>
                <p className="text-sm font-medium">{record.reviewedBy.fullName}</p>
                <p className="text-xs text-muted-foreground">Manager · {formatDate(record.reviewedAt!)} {formatTime(record.reviewedAt!)}</p>
              </div>
            </div>
          )}
        </div>
        
        <Button variant="outline" className="w-full mt-2" size="sm">
          View full record
        </Button>
      </div>
    </div>
  );
}