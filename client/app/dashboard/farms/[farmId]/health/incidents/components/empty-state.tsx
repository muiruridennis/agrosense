import { useRouter } from "next/navigation";
import { ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface IncidentsEmptyStateProps {
  farmId: string;
  hasFilters: boolean;
}

export function IncidentsEmptyState({
  farmId,
  hasFilters,
}: IncidentsEmptyStateProps) {
  const router = useRouter();

  return (
    <div className="rounded-xl border border-dashed bg-card/50 py-16 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <ShieldCheck className="h-5 w-5 text-muted-foreground" />
      </div>
      <p className="mt-4 text-sm font-medium">
        {hasFilters ? "No incidents match these filters" : "No incidents yet"}
      </p>
      <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
        {hasFilters
          ? "Try clearing the filters or widening the search."
          : "Convert an alert to an incident, or click New incident above to open one manually."}
      </p>
      {hasFilters && (
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() =>
            router.push(`/dashboard/farms/${farmId}/health/incidents`)
          }
        >
          <X className="mr-1.5 h-3.5 w-3.5" />
          Clear filters
        </Button>
      )}
    </div>
  );
}