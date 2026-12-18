"use client";

import { Card } from "@/components/ui/card";
import { History } from "lucide-react";

interface WithdrawalChange {
  at: string;
  byId: string;
  from: { egg: string | null; meat: string | null };
  to: { egg: string | null; meat: string | null };
  note: string;
}

interface WithdrawalHistoryCardProps {
  changes: WithdrawalChange[];
}

function formatDate(iso: string | null): string {
  if (!iso) return "none";
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function WithdrawalHistoryCard({
  changes,
}: WithdrawalHistoryCardProps) {
  if (!changes || changes.length === 0) return null;

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center gap-2">
        <History className="h-4 w-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold">Withdrawal change history</h2>
      </div>

      <ul className="space-y-3">
        {[...changes].reverse().map((change, i) => (
          <li
            key={i}
            className="rounded-lg border border-border p-3 text-xs"
          >
            <div className="mb-1.5 flex items-center justify-between text-muted-foreground">
              <span>{formatDateTime(change.at)}</span>
            </div>
            <div className="space-y-0.5">
              <p>
                <span className="text-muted-foreground">Eggs:</span>{" "}
                <span className="line-through text-muted-foreground">
                  {formatDate(change.from.egg)}
                </span>{" "}
                → <span className="font-medium">{formatDate(change.to.egg)}</span>
              </p>
              <p>
                <span className="text-muted-foreground">Meat:</span>{" "}
                <span className="line-through text-muted-foreground">
                  {formatDate(change.from.meat)}
                </span>{" "}
                → <span className="font-medium">{formatDate(change.to.meat)}</span>
              </p>
            </div>
            {change.note && (
              <p className="mt-1.5 italic text-muted-foreground">
                "{change.note}"
              </p>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}