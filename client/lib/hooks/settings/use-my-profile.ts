"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

export interface MyProfile {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  preferredLanguage: string;
  createdAt: string;
  deletionRequestedAt: string | null;
  deletedAt: string | null;
  // whatever else getProfile returns
  [key: string]: unknown;
}

export function useMyProfile() {
  return useQuery<MyProfile>({
    queryKey: ["settings", "me"],
    queryFn: async () => {
      const response = await apiClient.get<MyProfile>("/settings/me");
      return response.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}
