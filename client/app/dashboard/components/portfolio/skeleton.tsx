"use client";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function PortfolioSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] px-6 py-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-6 w-52" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-7 w-24 rounded-md" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="size-8 rounded-md" />
        </div>
      </div>

      <div className="space-y-6">
        {/* Needs Action hero */}
        <div>
          <Skeleton className="mb-3 h-3 w-32" />
          <Card className="h-[120px] w-full p-5">
            <div className="flex items-start gap-3">
              <Skeleton className="size-11 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          </Card>
        </div>

        {/* Data Gaps */}
        <div>
          <Skeleton className="mb-3 h-3 w-24" />
          <Card className="h-[140px] w-full p-5">
            <div className="space-y-3">
              <Skeleton className="h-4 w-48" />
              <div className="space-y-2">
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-3 w-3/5" />
              </div>
            </div>
          </Card>
        </div>

        {/* Farms grid */}
        <div>
          <Skeleton className="mb-3 h-3 w-16" />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[0, 1].map((i) => (
              <Card key={i} className="h-[160px] w-full p-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <Skeleton className="h-3 w-40" />
                  <Skeleton className="h-3 w-36" />
                  <div className="my-2 border-t border-border" />
                  <Skeleton className="h-3 w-44" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Financial exposure */}
        <div>
          <Skeleton className="mb-3 h-3 w-36" />
          <Card className="h-[120px] w-full p-5">
            <div className="space-y-2">
              <Skeleton className="h-6 w-64" />
              <Skeleton className="h-3 w-56" />
              <div className="my-2 border-t border-border" />
              <div className="flex items-center justify-between">
                <Skeleton className="h-3 w-48" />
                <Skeleton className="h-7 w-32 rounded-md" />
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}