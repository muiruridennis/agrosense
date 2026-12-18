"use client";

import { Building2 } from "lucide-react";
import { CreateFarmDialog } from "./CreateFarmDialog";

export function EmptyFarmsState() {
  return (
    <div className="mx-auto max-w-[1600px] px-6 py-6">
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="max-w-md text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-flock">
            <Building2 className="h-8 w-8 text-flock-foreground" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-foreground">
            No farms yet
          </h2>
          <p className="mt-2 text-sm text-foreground-muted">
            Add your first farm to start managing houses, flocks, and
            production records in AgroSense.
          </p>
          <div className="mt-6 flex justify-center">
            <CreateFarmDialog />
          </div>
        </div>
      </div>
    </div>
  );
}