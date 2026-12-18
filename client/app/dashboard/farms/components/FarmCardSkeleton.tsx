// app/dashboard/farms/components/FarmCardSkeleton.tsx
"use client";

export function FarmCardSkeleton() {
  return (
    <div className="relative flex flex-col overflow-hidden rounded-xl border border-border bg-card">
      {/* State badge row */}
      <div className="flex items-center justify-between px-5 pt-5">
        <div className="h-5 w-20 animate-pulse rounded-full bg-background-subtle" />
      </div>

      {/* Identity */}
      <div className="px-5 pt-4">
        <div className="h-4 w-3/4 animate-pulse rounded bg-background-subtle" />
        <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-background-subtle" />
      </div>

      {/* Reason */}
      <div className="px-5 pt-3">
        <div className="h-3 w-full animate-pulse rounded bg-background-subtle" />
        <div className="mt-1.5 h-3 w-2/3 animate-pulse rounded bg-background-subtle" />
      </div>

      {/* Metrics */}
      <div className="mt-5 grid grid-cols-3 gap-4 border-t border-border px-5 py-4">
        {[0, 1, 2].map((i) => (
          <div key={i}>
            <div className="h-4 w-14 animate-pulse rounded bg-background-subtle" />
            <div className="mt-1.5 h-2.5 w-16 animate-pulse rounded bg-background-subtle" />
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border px-5 py-3">
        <div className="h-3 w-24 animate-pulse rounded bg-background-subtle" />
        <div className="h-3 w-10 animate-pulse rounded bg-background-subtle" />
      </div>
    </div>
  );
}