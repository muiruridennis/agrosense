"use client";

import { Card } from "@/components/ui/card";
import { AgingReport } from "@/types/finance";
import { formatMoney } from "@/utils/finance.utils";

interface Props {
  receivables?: AgingReport;
  payables?: AgingReport;
}

export function AgingSummary({ receivables, payables }: Props) {
  return (
    <Card className="p-5">
      <h2 className="font-semibold">Owed</h2>
      <p className="mt-0.5 text-xs text-foreground-subtle">
        Money in and out, by age
      </p>

      <div className="mt-5 space-y-6">
        <Section
          title="Receivables"
          subtitle="Owed to you"
          report={receivables}
          tone="positive"
        />
        <Section
          title="Payables"
          subtitle="Owed by you"
          report={payables}
          tone="negative"
        />
      </div>
    </Card>
  );
}

function Section({
  title,
  subtitle,
  report,
  tone,
}: {
  title: string;
  subtitle: string;
  report?: AgingReport;
  tone: "positive" | "negative";
}) {
  if (!report) return null;
  const total = report.totalOutstanding;
  const color = tone === "positive" ? "text-success" : "text-danger";

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <div>
          <p className="text-sm font-medium">{title}</p>
          <p className="text-[11px] text-foreground-subtle">{subtitle}</p>
        </div>
        <p className={`text-lg font-semibold tabular-nums ${color}`}>
          {formatMoney(total)}
        </p>
      </div>

      <div className="mt-3 space-y-1.5 text-xs">
        <Bucket label="Not due" value={report.buckets.notDue} tone="muted" />
        <Bucket
          label="1–30 days"
          value={report.buckets.days1to30}
          tone="warning"
        />
        <Bucket
          label="31–60 days"
          value={report.buckets.days31to60}
          tone="warning"
        />
        <Bucket
          label="61+ days"
          value={report.buckets.days61plus}
          tone="danger"
        />
      </div>

      {report.byCounterparty.length > 0 && (
        <div className="mt-3 border-t border-border pt-2 text-[11px]">
          <p className="text-foreground-subtle">Top counterparties</p>
          <ul className="mt-1 space-y-0.5">
            {report.byCounterparty.slice(0, 3).map((c) => (
              <li
                key={c.counterparty}
                className="flex items-baseline justify-between text-foreground-muted"
              >
                <span className="truncate">{c.counterparty}</span>
                <span className="ml-2 shrink-0 tabular-nums">
                  {formatMoney(c.outstanding)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Bucket({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "muted" | "warning" | "danger";
}) {
  const color =
    value === 0
      ? "text-foreground-subtle"
      : tone === "danger"
        ? "text-danger"
        : tone === "warning"
          ? "text-warning"
          : "text-foreground-muted";
  return (
    <div className="flex items-baseline justify-between">
      <span className="text-foreground-subtle">{label}</span>
      <span className={`tabular-nums font-medium ${color}`}>
        {formatMoney(value)}
      </span>
    </div>
  );
}