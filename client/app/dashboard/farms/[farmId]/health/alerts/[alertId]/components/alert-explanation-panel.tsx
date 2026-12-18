"use client";

import { Card } from "@/components/ui/card";
import { AlertTriangle, CheckCircle2, Stethoscope, Info } from "lucide-react";
import type { AlertExplanation } from "@/types/health";

interface AlertExplanationPanelProps {
  explanation: AlertExplanation;
}

export function AlertExplanationPanel({ explanation }: AlertExplanationPanelProps) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold">What this might be</h2>
        {explanation.reviewStatus === "DRAFT_NOT_VET_REVIEWED" && (
          <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
            Draft
          </span>
        )}
      </div>

      {/* Vet prompt — the primary action recommendation */}
      <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 p-3">
        <div className="flex gap-2">
          <Stethoscope className="h-4 w-4 shrink-0 text-blue-700" />
          <p className="text-sm leading-relaxed text-blue-900">
            {explanation.vetPrompt}
          </p>
        </div>
      </div>

      {/* Notifiable disease notice */}
      {explanation.notifiableDiseaseNotice && (
        <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 p-3">
          <div className="flex gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-700" />
            <p className="text-sm leading-relaxed text-rose-900">
              {explanation.notifiableDiseaseNotice}
            </p>
          </div>
        </div>
      )}

      {/* Other causes to rule out */}
      {explanation.otherCauses.length > 0 && (
        <div className="mb-5">
          <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <Info className="h-3 w-3" />
            Also consider
          </p>
          <ul className="space-y-1.5">
            {explanation.otherCauses.map((cause, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-sm leading-relaxed"
              >
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />
                <span>{cause}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Suggested checks */}
      {explanation.suggestedChecks.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <CheckCircle2 className="h-3 w-3" />
            What to check
          </p>
          <ul className="space-y-1.5">
            {explanation.suggestedChecks.map((check, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-sm leading-relaxed"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>{check}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}