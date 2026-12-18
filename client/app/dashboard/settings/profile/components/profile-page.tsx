"use client";

import { User, KeyRound } from "lucide-react";
import { useMyProfile } from "@/lib/hooks/settings/use-my-profile";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ProfileInfoForm } from "./profile-info-form";
import { PasswordChangeForm } from "./password-change-form";
import { DangerZone } from "./danger-zone";

export function ProfilePage() {
  const { data: profile, isLoading } = useMyProfile();

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          <User className="h-6 w-6 text-primary" />
          Profile
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your personal information and account security.
        </p>
      </div>

      {/* Identity card */}
      {isLoading ? (
        <Card className="p-6">
          <Skeleton className="h-16 w-16 rounded-full" />
          <Skeleton className="mt-4 h-6 w-40" />
          <Skeleton className="mt-2 h-4 w-64" />
        </Card>
      ) : profile ? (
        <Card className="flex items-center gap-4 p-6">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">
            {getInitials(profile.fullName)}
          </div>
          <div className="min-w-0">
            <p className="text-lg font-semibold">{profile.fullName}</p>
            <p className="truncate text-sm text-muted-foreground">
              {profile.email}
            </p>
            {profile.phoneNumber && (
              <p className="truncate text-xs text-muted-foreground">
                {profile.phoneNumber}
              </p>
            )}
          </div>
        </Card>
      ) : null}

      {/* Info form */}
      {isLoading ? (
        <Card className="p-6">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="mt-4 h-10 w-full" />
          <Skeleton className="mt-3 h-10 w-full" />
        </Card>
      ) : profile ? (
        <ProfileInfoForm profile={profile} />
      ) : null}

      {/* Password form */}
      <Card className="p-6">
        <div className="mb-4 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">Password</h2>
        </div>
        <p className="mb-4 text-xs text-muted-foreground">
          Changing your password will log you out of all other devices.
        </p>
        <PasswordChangeForm />
      </Card>

      {profile && <DangerZone deletionRequestedAt={(profile as any).deletionRequestedAt ?? null} />}
    </div>
  );
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}