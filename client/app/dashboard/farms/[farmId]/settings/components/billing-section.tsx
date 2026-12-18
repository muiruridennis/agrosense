"use client";

import { Card } from "@/components/ui/card";
import { Landmark, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BillingSectionProps {
  farmId: string;
}

export function BillingSection({ farmId }: BillingSectionProps) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
            <Landmark className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold">Billing</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Plan, invoices, and payment methods for this farm.
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" disabled>
          Coming soon
          <ChevronRight className="ml-1 h-3.5 w-3.5" />
        </Button>
      </div>
    </Card>
  );
}