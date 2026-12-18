// app/dashboard/insights/page.tsx
"use client";

import { Suspense } from "react";
import { BriefingView } from "./components/BriefingView";

function Fallback() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-6 py-8">
      <div className="h-10 w-64 animate-pulse rounded bg-background-subtle" />
      <div className="h-4 w-48 animate-pulse rounded bg-background-subtle" />
      <div className="h-40 animate-pulse rounded-lg bg-background-subtle" />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Fallback />}>
      <BriefingView />
    </Suspense>
  );
}