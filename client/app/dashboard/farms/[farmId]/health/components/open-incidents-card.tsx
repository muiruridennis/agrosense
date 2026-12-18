"use client";

import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { IncidentRow } from "./incident-row";
import { EmptyState } from "./empty-state";
import { ShieldCheck } from "lucide-react";
import type { HealthIncident } from "@/types/health";

interface OpenIncidentsCardProps {
  incidents: HealthIncident[];
  farmId: string;
  totalOpen: number;
}

export function OpenIncidentsCard({
  incidents,
  farmId,
  totalOpen,
}: OpenIncidentsCardProps) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Open incidents</h2>
        {totalOpen > incidents.length && (
          <Button variant="ghost" size="sm" asChild>
            <Link
              href={`/dashboard/farms/${farmId}/health/incidents?openOnly=true`}
            >
              View all ({totalOpen})
            </Link>
          </Button>
        )}
      </div>

      {incidents.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No open incidents"
          description="Nothing requires case management right now."
        />
      ) : (
        <div className="-mx-1">
          {incidents.map((incident) => (
            <IncidentRow
              key={incident.id}
              incident={incident}
              farmId={farmId}
            />
          ))}
        </div>
      )}
    </Card>
  );
}