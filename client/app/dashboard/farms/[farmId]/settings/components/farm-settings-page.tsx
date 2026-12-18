"use client";

import { Settings, AlertCircle } from "lucide-react";
import { useFarmSettings } from "@/lib/hooks/settings/use-farm-settings";
import { useScope } from "@/lib/hooks/useScope";
import { useFarmRole } from "@/providers/FarmRoleContext"; // ← confirm this exists
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FarmInfoForm } from "./farm-info-form";
import { LockedFieldsCard } from "./locked-fields-card";
import { ManageSection } from "./manage-section";
import { OwnershipSection } from "./ownership-section";
import { BillingSection } from "./billing-section";
import { DangerZoneSection } from "./danger-zone-section";

export function FarmSettingsPage() {
  const { farmId } = useScope();
  const { role } = useFarmRole();
  const { data: farm, isLoading, isError } = useFarmSettings();

  const isOwner = role === "owner";

  if (!farmId) {
    return (
      <div className="p-6">
        <p className="text-sm text-muted-foreground">
          Select a farm to view its settings.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          <Settings className="h-6 w-6 text-primary" />
          Farm settings
        </h1>
        {farm && (
          <p className="mt-1 text-sm text-muted-foreground">{farm.name}</p>
        )}
      </div>

      {/* Non-owner banner */}
      {!isOwner && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="text-sm font-medium text-amber-900">
              Read-only view
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              Only the farm owner can change farm settings. You can see the
              current values but cannot edit them.
            </p>
          </div>
        </div>
      )}

      {/* Loading / Error / Content */}
      {isLoading ? (
        <>
          <Card className="p-6">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="mt-4 h-10 w-full" />
            <Skeleton className="mt-3 h-10 w-full" />
            <Skeleton className="mt-3 h-10 w-full" />
          </Card>
          <Card className="p-6">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="mt-4 h-6 w-48" />
            <Skeleton className="mt-2 h-6 w-48" />
          </Card>
        </>
      ) : isError || !farm ? (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          Could not load farm settings. Try refreshing.
        </Card>
      ) : (
        <>
          <FarmInfoForm farm={farm} isOwner={isOwner} />
          <LockedFieldsCard farm={farm} />
          <ManageSection farmId={farmId} />
          <OwnershipSection farmId={farmId} isOwner={isOwner} />
          <BillingSection farmId={farmId} />
          <DangerZoneSection
            farmId={farmId}
            farmName={farm.name}
            isOwner={isOwner}
          />
        </>
      )}
    </div>
  );
}