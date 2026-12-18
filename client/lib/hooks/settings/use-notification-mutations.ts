"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import type {
  NotificationChannel,
  QuietHours,
} from "./use-notification-preferences";
export type CategoryPriority = "low" | "medium" | "high" | "critical";
export type CategoryFrequency = "instant" | "daily" | "weekly";

export interface CategorySettings {
  enabled: boolean;
  priority: CategoryPriority;
  frequency: CategoryFrequency;
}

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (patch: {
      channels?: Partial<Record<NotificationChannel, boolean>>;
      quietHours?: Partial<QuietHours>;
    }) => {
      const response = await apiClient.patch(
        "/settings/me/notifications",
        patch,
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Preferences saved");
      queryClient.invalidateQueries({
        queryKey: ["settings", "me", "notifications"],
      });
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not save preferences");
    },
  });
}

export function useResetNotificationPreferences() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await apiClient.post(
        "/settings/me/notifications/reset",
      );
      return response.data;
    },
    onSuccess: () => {
      toast.success("Preferences reset to defaults");
      queryClient.invalidateQueries({
        queryKey: ["settings", "me", "notifications"],
      });
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not reset preferences");
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      category: string;
      settings: Partial<CategorySettings>;
    }) => {
      const response = await apiClient.patch(
        "/settings/me/notifications",
        {
          categories: {
            [data.category]: data.settings,
          },
        },
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["settings", "me", "notifications"],
      });
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not update category");
    },
  });
}