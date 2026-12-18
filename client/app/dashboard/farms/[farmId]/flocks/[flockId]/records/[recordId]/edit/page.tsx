// app/dashboard/farms/[farmId]/flocks/[flockId]/records/[recordId]/edit/page.tsx

import { RecordFormPage } from "../../new/components/RecordFormPage";


interface Props {
  params: Promise<{ farmId: string; flockId: string; recordId: string }>;
}

export default async function Page({ params }: Props) {
  const { farmId, flockId, recordId } = await params;
  return (
    <RecordFormPage farmId={farmId} flockId={flockId} recordId={recordId} />
  );
}