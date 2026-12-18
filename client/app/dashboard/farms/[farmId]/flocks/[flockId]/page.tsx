// app/dashboard/farms/[farmId]/flocks/[flockId]/page.tsx

import { FlockDetailPage } from "./components/FlockDetailPage";


interface Props {
  params: Promise<{ farmId: string; flockId: string }>;
}

export default async function Page({ params }: Props) {
  const { farmId, flockId } = await params;
  return <FlockDetailPage farmId={farmId} flockId={flockId} />;
}