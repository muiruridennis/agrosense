// app/dashboard/components/owner/parts/PromoBanner.tsx
"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Lightbulb } from "lucide-react";

export function PromoBanner() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/50 bg-gradient-to-r from-card via-card to-amber-500/[0.03]">
      <div className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10">
            <Lightbulb className="h-6 w-6 text-amber-500" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Keep your flock healthy
            </h3>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              Timely vaccinations and proper feed management lead to higher
              productivity and better profits.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link
            href="/dashboard/health-guide"
            className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-4 py-2.5 text-sm font-semibold text-[#070B14] transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-amber-400/25"
          >
            View Health Guide
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
          </Link>

          <div className="relative hidden h-16 w-16 overflow-hidden rounded-xl bg-muted sm:block">
            <Image
              src="/images/placeholder-chicken.jpg"
              alt="Healthy chicken"
              fill
              className="object-cover"
              sizes="64px"
            />
          </div>
        </div>
      </div>
    </div>
  );
}