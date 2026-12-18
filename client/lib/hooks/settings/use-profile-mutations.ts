"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";

export function useUpdateMyProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      fullName?: string;
      preferredLanguage?: string;
    }) => {
      const response = await apiClient.patch("/settings/me", data);
      return response.data;
    },
    onSuccess: () => {
      toast.success("Profile updated");
      queryClient.invalidateQueries({ queryKey: ["settings", "me"] });
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not update profile");
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (data: {
      currentPassword: string;
      newPassword: string;
    }) => {
      const response = await apiClient.post("/settings/me/password", data);
      return response.data;
    },
    onSuccess: () => {
      toast.success("Password changed. Other devices have been logged out.");
    },
    onError: (error: any) => {
      // Backend returns 401 for wrong current password, 400 for policy violations
      toast.error(error?.message ?? "Could not change password");
    },
  });
}