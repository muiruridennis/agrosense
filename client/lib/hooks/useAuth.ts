// lib/hooks/useAuth.ts
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { apiClient, ApiError } from "@/lib/api/client";
import { toast } from "sonner";

export interface LoginWithCodeResponse {
  user: {
    id: string;
    phoneNumber: string;
    fullName: string;
    role: string;
    [key: string]: unknown;
  };
  requiresPasswordSetup: boolean;
}

export function useLoginWithCode() {
  const router = useRouter();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ phone, code }: { phone: string; code: string }) => {
      const env = await apiClient.post<LoginWithCodeResponse>(
        `/auth/login-with-code`,
        { phone, code },
      );
      return env.data;
    },
    onSuccess: (data) => {
      // Invalidate auth queries so the user's session is fetched
      qc.invalidateQueries({ queryKey: ["auth"] });

      if (data.requiresPasswordSetup) {
        router.push("/auth/set-password");
      } else {
        router.push("/dashboard");
      }
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        // Backend returns specific messages:
        // - "Invalid phone or code"
        // - "Login code has expired"
        // - "Too many attempts. Ask the farm owner for a new code."
        // - "No login code is pending for this account"
        // - "This account uses password login"
        toast.error(err.message);
      } else {
        toast.error("Unable to log in. Please try again.");
      }
    },
  });

  
}

