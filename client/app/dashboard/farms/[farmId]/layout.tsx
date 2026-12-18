// app/dashboard/farms/[farmId]/layout.tsx

import { FarmLayoutShell } from "./components/FarmLayoutShell";

interface Props {
  children: React.ReactNode;
  params: Promise<{ farmId: string }>;
}

export default async function FarmLayout({ children, params }: Props) {
  const { farmId } = await params;
  return <FarmLayoutShell farmId={farmId}>{children}</FarmLayoutShell>;
}