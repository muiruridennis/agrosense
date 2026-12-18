// app/dashboard/farms/[farmId]/flocks/components/FlocksPageSkeleton.tsx
"use client";

export function FlocksPageSkeleton() {
  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div className="h-3 w-24 animate-pulse rounded bg-background-subtle" />
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-7 w-32 animate-pulse rounded bg-background-subtle" />
            <div className="h-3 w-48 animate-pulse rounded bg-background-subtle" />
          </div>
          <div className="h-9 w-28 animate-pulse rounded-lg bg-background-subtle" />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-8 w-20 animate-pulse rounded-lg bg-background-subtle"
            />
          ))}
        </div>
        <div className="h-9 w-56 animate-pulse rounded-lg bg-background-subtle" />
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border bg-background-subtle/40 px-5 py-2.5">
          <div className="h-2.5 w-64 animate-pulse rounded bg-background-subtle" />
        </div>
        <div className="divide-y divide-border">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4">
              <div className="h-4 w-32 animate-pulse rounded bg-background-subtle" />
              <div className="h-4 w-20 animate-pulse rounded bg-background-subtle" />
              <div className="h-4 w-12 animate-pulse rounded bg-background-subtle" />
              <div className="ml-auto h-4 w-16 animate-pulse rounded bg-background-subtle" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}