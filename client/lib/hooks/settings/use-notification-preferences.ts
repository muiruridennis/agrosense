"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";

export type NotificationChannel = "email" | "sms" | "push" | "inApp" | "whatsapp";

export interface QuietHours {
  enabled: boolean;
  start: string;      // "HH:MM"
  end: string;        // "HH:MM"
  days: string[];     // ["MON", "TUE", ...]
  overrideForCritical: boolean;
}

export interface NotificationPreferences {
  channels: Record<NotificationChannel, boolean>;
  quietHours: QuietHours | null;
  // Server also returns categories, defaultFrequency, digestPreferences, escalationRules.
  // We pass them through untouched on save, even though the UI doesn't edit them.
  categories?: Record<string, unknown>;
  defaultFrequency?: "instant" | "daily" | "weekly";
  digestPreferences?: Record<string, unknown>;
  escalationRules?: Record<string, unknown> | null;
}

export function useNotificationPreferences() {
  return useQuery<NotificationPreferences>({
    queryKey: ["settings", "me", "notifications"],
    queryFn: async () => {
      const response = await apiClient.get<NotificationPreferences>(
        "/settings/me/notifications",
      );
      return response.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}