// app/dashboard/farms/[farmId]/flocks/components/FlockDetailSkeleton.tsx
"use client";

export function FlockDetailSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-6 py-6">
      <div className="space-y-3">
        <div className="h-3 w-24 animate-pulse rounded bg-background-subtle" />
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-7 w-56 animate-pulse rounded bg-background-subtle" />
            <div className="h-3 w-72 animate-pulse rounded bg-background-subtle" />
          </div>
          <div className="h-9 w-32 animate-pulse rounded-lg bg-background-subtle" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-xl bg-background-subtle"
          />
        ))}
      </div>

      <div className="h-10 w-80 animate-pulse rounded-lg bg-background-subtle" />

      <div className="h-96 animate-pulse rounded-2xl bg-background-subtle" />
    </div>
  );
}
