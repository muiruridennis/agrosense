// app/dashboard/farms/[farmId]/houses/page.tsx
//
// Route shim for the Houses page. Next.js 15 passes params as a Promise.
// All the real logic lives in HousesPage.

import { notFound } from "next/navigation";
import { HousesPage } from "./components/HousesPage";

interface PageProps {
  params: Promise<{ farmId: string }>;
}

export default async function HousesRoute({ params }: PageProps) {
  const { farmId } = await params;
  if (!farmId) notFound();
  return <HousesPage farmId={farmId} />;
}