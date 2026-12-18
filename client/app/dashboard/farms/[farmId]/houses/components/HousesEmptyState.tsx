"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function HousesEmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-input bg-card px-6 py-16 text-center">
      <h2 className="text-lg font-semibold text-foreground">
        Set up your first house
      </h2>
      <p className="mt-1 max-w-md text-sm text-foreground-muted">
        A poultry house holds your flocks. Create one to start tracking birds,
        production, and health on this farm.
      </p>
      <Button onClick={onCreate} className="mt-5">
        <Plus className="mr-1.5 size-4" aria-hidden />
        Create house
      </Button>
    </div>
  );
}