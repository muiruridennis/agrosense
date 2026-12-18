"use client";

import { useRouter } from "next/navigation";
import { Bird, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  farmId: string;
}

export function EmptyState({ farmId }: EmptyStateProps) {
  const router = useRouter();

  return (
    <div className="rounded-xl border border-dashed bg-card/50 py-16 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <Bird className="h-5 w-5 text-muted-foreground" />
      </div>
      <p className="mt-4 text-sm font-medium">No flocks on this farm</p>
      <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
        Add a flock to start planning vaccinations.
      </p>
      <Button
        variant="outline"
        size="sm"
        className="mt-4"
        onClick={() => router.push(`/dashboard/farms/${farmId}/flocks`)}
      >
        Go to flocks
        <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
      </Button>
    </div>
  );
}