import { RecordFormPage } from "./components/RecordFormPage";

interface Props {
  params: Promise<{ farmId: string; flockId: string }>;
}

export default async function Page({ params }: Props) {
  const { farmId, flockId } = await params;

  return <RecordFormPage farmId={farmId} flockId={flockId} />;
}
