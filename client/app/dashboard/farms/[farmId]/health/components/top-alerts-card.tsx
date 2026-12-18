"use client";

import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertRow } from "./alert-row";
import { EmptyState } from "./empty-state";
import { CheckCircle2 } from "lucide-react";
import type { HealthAlert } from "@/types/health";

interface TopAlertsCardProps {
  alerts: HealthAlert[];
  farmId: string;
  total: number;
}

export function TopAlertsCard({ alerts, farmId, total }: TopAlertsCardProps) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Active alerts</h2>
        {total > alerts.length && (
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/dashboard/farms/${farmId}/health/alerts?status=active`}>
              View all ({total})
            </Link>
          </Button>
        )}
      </div>

      {alerts.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="All clear"
          description="No active alerts on this farm right now."
        />
      ) : (
        <div className="-mx-1">
          {alerts.map((alert) => (
            <AlertRow key={alert.id} alert={alert} farmId={farmId} />
          ))}
        </div>
      )}
    </Card>
  );
}