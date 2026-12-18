"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";

export function useRequestPhoneChange() {
  return useMutation({
    mutationFn: async (newPhone: string) => {
      const res = await apiClient.post("/settings/me/phone/request-change", {
        newPhone,
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success("Verification code sent to your new phone");
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not send verification code");
    },
  });
}

export function useConfirmPhoneChange() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (code: string) => {
      const res = await apiClient.post("/settings/me/phone/confirm-change", {
        code,
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success("Phone number updated. Other devices have been logged out.");
      queryClient.invalidateQueries({ queryKey: ["settings", "me"] });
    },
    onError: (error: any) => {
      toast.error(error?.message ?? "Could not verify code");
    },
  });
}

export function useCancelPhoneChange() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await apiClient.post("/settings/me/phone/cancel-change");
    },
    onSuccess: () => {
      toast.success("Phone change cancelled");
      queryClient.invalidateQueries({ queryKey: ["settings", "me"] });
    },
  });
}