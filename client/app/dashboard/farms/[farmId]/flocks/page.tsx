import { FlocksPage } from "./components/FlocksPage";

interface Props {
  params: Promise<{ farmId: string }>;
}

export default async function Page({ params }: Props) {
  const { farmId } = await params;
  return <FlocksPage farmId={farmId} />;
}
