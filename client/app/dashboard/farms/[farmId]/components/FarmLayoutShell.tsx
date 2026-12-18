"use client";

import { FarmRoleProvider } from "@/providers/FarmRoleContext";
import { useMyFarmRole } from "@/lib/hooks/useMyFarmRole";

interface Props {
  farmId: string;
  children: React.ReactNode;
}

export function FarmLayoutShell({ farmId, children }: Props) {
  const { data: role, isLoading } = useMyFarmRole(farmId);
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-[12.5px] text-foreground-subtle">
          Loading farm access…
        </p>
      </div>
    );
  }

  if (!role) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="max-w-sm text-center">
          <p className="text-[13px] font-medium text-foreground">
            No access to this farm
          </p>
          <p className="mt-1 text-[11.5px] text-foreground-subtle">
            You don't have a role on this farm, or your membership has been
            deactivated.
          </p>
        </div>
      </div>
    );
  }

  return (
    <FarmRoleProvider role={role} farmId={farmId}>
      {children}
    </FarmRoleProvider>
  );
}