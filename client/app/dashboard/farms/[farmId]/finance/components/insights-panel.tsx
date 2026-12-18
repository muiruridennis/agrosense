"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertTriangle,
  AlertOctagon,
  Eye,
  Info,
  Sparkles,
} from "lucide-react";
import { InsightsResponse, InsightSeverity } from "@/types/finance";
import { SEVERITY_LABEL, severityVisual } from "@/utils/finance.utils";

interface Props {
  data?: InsightsResponse;
  max?: number;
}

const ICONS: Record<InsightSeverity, React.ComponentType<{ className?: string }>> = {
  [InsightSeverity.CRITICAL]: AlertOctagon,
  [InsightSeverity.WARNING]: AlertTriangle,
  [InsightSeverity.WATCH]: Eye,
  [InsightSeverity.INFO]: Info,
};

export function InsightsPanel({ data, max = 3 }: Props) {
  if (!data) return null;

  const items = data.insights.slice(0, max);

  if (items.length === 0) {
    return (
      <Card className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-success-bg text-success">
            <Sparkles className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold">Nothing needs attention</p>
            <p className="mt-1 text-sm text-foreground-muted">
              No spending spikes, overdue bills or margin drops detected.
            </p>
            {data.notes.length > 0 && (
              <p className="mt-2 text-xs text-foreground-subtle">
                {data.notes[0]}
              </p>
            )}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-semibold">Insights</h2>
          <p className="text-xs text-foreground-subtle">
            Detected from {data.historyDays} days of history
          </p>
        </div>
        {data.insights.length > max && (
          <Badge variant="outline" className="bg-muted text-foreground-muted">
            +{data.insights.length - max} more
          </Badge>
        )}
      </div>

      <div className="space-y-3">
        {items.map((ins, i) => {
          const v = severityVisual(ins.severity);
          const Icon = ICONS[ins.severity];
          return (
            <div
              key={i}
              className="rounded-md border border-border p-3"
            >
              <div className="flex items-start gap-2.5">
                <div className={`mt-0.5 shrink-0 ${v.iconClass}`}>
                  <Icon className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className={v.badgeClass}>
                      {SEVERITY_LABEL[ins.severity]}
                    </Badge>
                    <p className="text-sm font-medium">{ins.title}</p>
                  </div>
                  <p className="mt-1 text-xs text-foreground-muted">
                    {ins.summary}
                  </p>
                  {ins.suggestedActions.length > 0 && (
                    <ul className="mt-2 space-y-0.5 text-xs text-foreground-subtle">
                      {ins.suggestedActions.slice(0, 2).map((a, j) => (
                        <li key={j} className="flex gap-1.5">
                          <span>·</span>
                          <span>{a}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}