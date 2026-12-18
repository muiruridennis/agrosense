// app/dashboard/farms/[farmId]/components/FarmPageSkeleton.tsx
"use client";

export function FarmPageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-20 animate-pulse rounded-xl bg-background-subtle" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="h-[220px] animate-pulse rounded-2xl bg-background-subtle" />
        <div className="h-[220px] animate-pulse rounded-2xl bg-background-subtle" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-36 animate-pulse rounded-xl bg-background-subtle"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="h-72 animate-pulse rounded-2xl bg-background-subtle" />
        <div className="h-72 animate-pulse rounded-2xl bg-background-subtle" />
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-48 animate-pulse rounded-2xl bg-background-subtle"
          />
        ))}
      </div>
      <div className="h-40 animate-pulse rounded-2xl bg-background-subtle" />
    </div>
  );
}