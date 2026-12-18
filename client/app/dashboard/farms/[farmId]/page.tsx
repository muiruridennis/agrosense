
import { Suspense } from "react";
import { FarmDetailPage } from "./components/FarmDetailPage";
import { DashboardSkeleton } from "../../components/ui/dashboard-skeleton";

interface Props {
  params: Promise<{ farmId: string }>;
}

export default async function Page({ params }: Props) {
  const { farmId } = await params;
  // return <FarmDetailPage farmId={farmId} />;
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      {/* <FarmDetailPage farmId={farmId} /> */}
    </Suspense>
  );
}