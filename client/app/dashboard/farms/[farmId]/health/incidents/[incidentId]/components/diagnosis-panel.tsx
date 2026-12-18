"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Stethoscope, CheckCircle2, FlaskConical, UserCog } from "lucide-react";
import type { DiagnosisSourceType, IncidentDiagnosis } from "@/types/health";

const SOURCE_LABELS: Record<DiagnosisSourceType, string> = {
  veterinarian: "Veterinarian",
  laboratory: "Laboratory",
  paraprofessional: "Paraprofessional",
};

const SOURCE_ICONS: Record<DiagnosisSourceType, typeof Stethoscope> = {
  veterinarian: Stethoscope,
  laboratory: FlaskConical,
  paraprofessional: UserCog,
};

interface DiagnosisPanelProps {
  diagnosis: IncidentDiagnosis | null;
  isClosed: boolean;
  onRecord: (data: {
    diagnosis: string;
    sourceType: DiagnosisSourceType;
    sourceName: string;
    note?: string;
  }) => void;
  isPending: boolean;
}

export function DiagnosisPanel({
  diagnosis,
  isClosed,
  onRecord,
  isPending,
}: DiagnosisPanelProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [sourceType, setSourceType] =
    useState<DiagnosisSourceType>("veterinarian");
  const [sourceName, setSourceName] = useState("");
  const [note, setNote] = useState("");

  const reset = () => {
    setName("");
    setSourceType("veterinarian");
    setSourceName("");
    setNote("");
  };

  const canSubmit =
    name.trim().length >= 3 && sourceName.trim().length >= 2;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onRecord({
      diagnosis: name.trim(),
      sourceType,
      sourceName: sourceName.trim(),
      note: note.trim() || undefined,
    });
    setOpen(false);
    reset();
  };

  // Already confirmed — show read-only diagnosis
  if (diagnosis) {
    const Icon = SOURCE_ICONS[diagnosis.sourceType] ?? Stethoscope;
    return (
      <Card className="border-emerald-200 bg-emerald-50/50 p-5">
        <div className="mb-3 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <p className="text-sm font-semibold text-emerald-900">Diagnosis</p>
        </div>
        <p className="text-lg font-semibold">{diagnosis.name}</p>
        <div className="mt-3 flex items-center gap-2 text-xs text-emerald-800">
          <Icon className="h-3.5 w-3.5" />
          <span>
            {SOURCE_LABELS[diagnosis.sourceType]} · {diagnosis.sourceName}
          </span>
        </div>
        <p className="mt-1 text-xs text-emerald-700">
          Recorded {new Date(diagnosis.recordedAt).toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </p>
      </Card>
    );
  }

  // No diagnosis yet
  return (
    <>
      <Card className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">No diagnosis yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              A confirmed diagnosis requires a named source — vet, lab, or
              paraprofessional. AgroSense never infers one.
            </p>
          </div>
          {!isClosed && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setOpen(true)}
              disabled={isPending}
            >
              Record diagnosis
            </Button>
          )}
        </div>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Record a diagnosis</DialogTitle>
            <DialogDescription>
              Only record this when a vet, laboratory, or paraprofessional has
              confirmed it. This becomes part of the incident's permanent record.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="diagnosis-name" className="text-xs">
                Diagnosis
              </Label>
              <Input
                id="diagnosis-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Newcastle disease (confirmed by PCR)"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="source-type" className="text-xs">
                  Confirmed by
                </Label>
                <Select
                  value={sourceType}
                  onValueChange={(v) => setSourceType(v as DiagnosisSourceType)}
                >
                  <SelectTrigger id="source-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="veterinarian">Veterinarian</SelectItem>
                    <SelectItem value="laboratory">Laboratory</SelectItem>
                    <SelectItem value="paraprofessional">
                      Paraprofessional
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="source-name" className="text-xs">
                  Name
                </Label>
                <Input
                  id="source-name"
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  placeholder={
                    sourceType === "laboratory"
                      ? "e.g. Kenya Vet Labs"
                      : "e.g. Dr. Otieno"
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="diagnosis-note" className="text-xs">
                Note (optional)
              </Label>
              <Textarea
                id="diagnosis-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Any supporting context for the diagnosis."
                rows={2}
                className="resize-none"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={!canSubmit || isPending}>
              {isPending ? "Recording…" : "Record diagnosis"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}