"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { AlertRuleKey } from "@/types/health";

interface EvidenceShape {
  observed?: Record<string, unknown>;
  baseline?: Record<string, unknown>;
  thresholds?: Record<string, unknown>;
  dataQuality?: {
    baselineDaysUsed?: number;
    baselineStrength?: string;
    triggerRecordUnreviewed?: boolean;
  };
  triggerDate?: string;
}

const RULE_LABELS: Record<AlertRuleKey, string> = {
  mortality_spike: "Mortality spike",
  mortality_trend: "Mortality trend",
  feed_drop: "Feed drop",
  water_drop: "Water drop",
  egg_drop: "Egg drop",
  sick_ratio: "Sick ratio",
  compound_signals: "Multiple signals",
  missing_records: "Missing records",
};

function formatValue(key: string, value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "number") {
    if (key.toLowerCase().includes("pct")) return `${value.toFixed(2)}%`;
    if (key.toLowerCase().includes("rate")) return value.toFixed(4);
    return value.toLocaleString();
  }
  if (typeof value === "string") return value;
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function prettyKey(key: string): string {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (s) => s.toUpperCase())
    .replace(/_/g, " ");
}

interface AlertEvidencePanelProps {
  ruleKey: AlertRuleKey;
  evidence: Record<string, unknown>;
}

export function AlertEvidencePanel({ ruleKey, evidence }: AlertEvidencePanelProps) {
  const e = evidence as EvidenceShape;
  const observed = e.observed ?? {};
  const baseline = e.baseline ?? {};
  const thresholds = e.thresholds ?? {};
  const dataQuality = e.dataQuality;

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Evidence</h2>
        <Badge variant="outline" className="text-[10px] uppercase tracking-wide">
          {RULE_LABELS[ruleKey] ?? ruleKey}
        </Badge>
      </div>

      {/* Observed */}
      {Object.keys(observed).length > 0 && (
        <div className="mb-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Observed
          </p>
          <div className="space-y-1.5">
            {Object.entries(observed).map(([key, value]) => (
              <div
                key={key}
                className="flex items-baseline justify-between gap-4 text-sm"
              >
                <span className="text-muted-foreground">{prettyKey(key)}</span>
                <span className="font-medium tabular-nums">
                  {formatValue(key, value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Baseline */}
      {Object.keys(baseline).length > 0 && (
        <div className="mb-4 border-t pt-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Baseline (last 7 days)
          </p>
          <div className="space-y-1.5">
            {Object.entries(baseline).map(([key, value]) => (
              <div
                key={key}
                className="flex items-baseline justify-between gap-4 text-sm"
              >
                <span className="text-muted-foreground">{prettyKey(key)}</span>
                <span className="font-medium tabular-nums">
                  {formatValue(key, value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Thresholds */}
      {Object.keys(thresholds).length > 0 && (
        <div className="mb-4 border-t pt-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Thresholds
          </p>
          <div className="space-y-1.5">
            {Object.entries(thresholds).map(([key, value]) => (
              <div
                key={key}
                className="flex items-baseline justify-between gap-4 text-sm"
              >
                <span className="text-muted-foreground">{prettyKey(key)}</span>
                <span className="font-medium tabular-nums">
                  {formatValue(key, value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Data quality */}
      {dataQuality && (
        <div className="border-t pt-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Data quality
          </p>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Baseline days</span>
              <span className="font-medium">
                {dataQuality.baselineDaysUsed ?? "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Baseline strength</span>
              <span
                className={
                  dataQuality.baselineStrength === "adequate"
                    ? "font-medium text-emerald-700"
                    : "font-medium text-amber-700"
                }
              >
                {dataQuality.baselineStrength ?? "—"}
              </span>
            </div>
            {dataQuality.triggerRecordUnreviewed && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Record state</span>
                <span className="font-medium text-amber-700">
                  Not yet reviewed
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}