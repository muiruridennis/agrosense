// lib/hooks/useMyFarmRole.ts
"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import type { FarmMemberRole } from "@/types";

interface UserFarmMembership {
  id?: string;
  userId?: string;
  farmId?: string;
  role?: string | FarmMemberRole | null;
  isActive?: boolean;
  farm?: {
    id?: string;
    name?: string;
    role?: string | FarmMemberRole | null;
  };
}

export function useMyFarmRole(farmId: string) {
  return useQuery<FarmMemberRole | null>({
    queryKey: ["users", "me", "farms", farmId, "role"],
    queryFn: async () => {
      const res = await apiClient.get<UserFarmMembership[]>("/users/me/farms");
      const memberships = Array.isArray(res.data) ? res.data : [];

      const membership = memberships.find((m) => {
        const memberFarmId = m?.farmId ?? m?.farm?.id;
        const isActive = m?.isActive ?? true;
        return memberFarmId === farmId && isActive;
      });

      const rawRole = membership?.role ?? membership?.farm?.role;
      if (!rawRole || typeof rawRole !== "string") return null;

      const normalized = rawRole.toLowerCase();
      if (normalized === "owner") return "owner" as FarmMemberRole;
      if (normalized === "manager") return "manager" as FarmMemberRole;
      if (normalized === "worker") return "worker" as FarmMemberRole;
      return null;
    },
    enabled: !!farmId,
    staleTime: 5 * 60 * 1000,
  });
}
