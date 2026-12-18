"use client";

import { Card } from "@/components/ui/card";
import { PackageSearch } from "lucide-react";

export function EmptyState() {
  return (
    <Card className="flex flex-col items-center gap-3 p-12 text-center">
      <PackageSearch className="size-10 text-[var(--color-foreground-subtle)]" />
      <div>
        <p className="font-medium">Select a farm</p>
        <p className="text-sm text-[var(--color-foreground-muted)]">
          Inventory is farm-scoped. Pick a farm to continue.
        </p>
      </div>
    </Card>
  );
}