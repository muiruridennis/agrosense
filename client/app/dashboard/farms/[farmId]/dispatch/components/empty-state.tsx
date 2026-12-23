"use client";

import { Card } from "@/components/ui/card";
import { Truck } from "lucide-react";

export function EmptyState() {
  return (
    <Card className="flex flex-col items-center gap-3 p-12 text-center">
      <Truck className="size-10 text-foreground-subtle" />
      <div>
        <p className="font-medium">Select a farm</p>
        <p className="text-sm text-foreground-muted">
          Choose a farm to see what's leaving it.
        </p>
      </div>
    </Card>
  );
}