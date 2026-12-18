// lib/hooks/useFarmMembers.ts
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, ApiError } from "@/lib/api/client";
import {
  CreateMemberInput,
  CreateMemberResult,
  FarmMember,
  IncomingOwnershipOffer,
  MemberAuditEntry,
  MemberListResult,
  MemberSummary,
  OfferOwnershipInput,
  OwnershipOfferView,
  OwnershipTransferAcceptResult,
  RegenerateCodeResult,
  UpdateMemberInput,
} from "@/types/farm-members";

// ── Query keys ────────────────────────────────────────────────────────────
export const memberKeys = {
  all: ["farm-members"] as const,
  list: (farmId: string) => [...memberKeys.all, farmId, "list"] as const,
  summary: (farmId: string) => [...memberKeys.all, farmId, "summary"] as const,
  pendingTransfer: (farmId: string) =>
    [...memberKeys.all, farmId, "pending-transfer"] as const,
  incomingTransfers: () => ["farm-members", "incoming-transfers"] as const,
};

function getErr(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message;
  return fallback;
}

// ── Queries ───────────────────────────────────────────────────────────────
export function useMembers(farmId: string) {
  return useQuery({
    queryKey: memberKeys.list(farmId),
    queryFn: async () => {
      const env = await apiClient.get<MemberListResult>(
        `/farms/${farmId}/members`,
        { limit: 200 },
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}

export function useMemberSummary(farmId: string) {
  return useQuery({
    queryKey: memberKeys.summary(farmId),
    queryFn: async () => {
      const env = await apiClient.get<MemberSummary>(
        `/farms/${farmId}/members/summary`,
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 60 * 1000,
  });
}

export function usePendingTransfer(farmId: string) {
  return useQuery({
    queryKey: memberKeys.pendingTransfer(farmId),
    queryFn: async () => {
      const env = await apiClient.get<OwnershipOfferView | null>(
        `/farms/${farmId}/members/transfer-ownership`,
      );
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}

export function useIncomingTransfers() {
  return useQuery({
    queryKey: memberKeys.incomingTransfers(),
    queryFn: async () => {
      const env = await apiClient.get<IncomingOwnershipOffer[]>(
        `/users/me/ownership-transfers`,
      );
      return env.data;
    },
    staleTime: 30 * 1000,
  });
}

// ── Mutations ─────────────────────────────────────────────────────────────
export function useCreateMember(farmId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateMemberInput) => {
      const env = await apiClient.post<CreateMemberResult>(
        `/farms/${farmId}/members`,
        input,
      );
      return env.data;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: memberKeys.list(farmId) });
      qc.invalidateQueries({ queryKey: memberKeys.summary(farmId) });
      if (data.delivery === "sms") {
        toast.success("Invitation sent by SMS");
      } else if (data.delivery === "not_required") {
        toast.success("Member added — they can log in as usual");
      }
      // handover is handled by the caller (shows code modal)
      // blocked / sms_failed shown by caller as error
    },
    onError: (err) => toast.error(getErr(err, "Unable to add member.")),
  });
}

export function useUpdateMember(farmId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      memberId,
      data,
    }: {
      memberId: string;
      data: UpdateMemberInput;
    }) => {
      const env = await apiClient.patch<FarmMember>(
        `/farms/${farmId}/members/${memberId}`,
        data,
      );
      return env.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: memberKeys.list(farmId) });
      qc.invalidateQueries({ queryKey: memberKeys.summary(farmId) });
      toast.success("Member updated");
    },
    onError: (err) => toast.error(getErr(err, "Unable to update member.")),
  });
}

export function useRemoveMember(farmId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      memberId,
      reason,
    }: {
      memberId: string;
      reason?: string;
    }) => {
      await apiClient.delete(`/farms/${farmId}/members/${memberId}`, {
        data: { reason }
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: memberKeys.list(farmId) });
      qc.invalidateQueries({ queryKey: memberKeys.summary(farmId) });
      toast.success("Member removed");
    },
    onError: (err) => toast.error(getErr(err, "Unable to remove member.")),
  });
}

export function useRegenerateCode(farmId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      memberId,
      delivery,
    }: {
      memberId: string;
      delivery: "sms" | "handover";
    }) => {
      const env = await apiClient.post<RegenerateCodeResult>(
        `/farms/${farmId}/members/${memberId}/login-code`,
        { delivery },
      );
      return env.data;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: memberKeys.list(farmId) });
      if (data.delivery === "sms") {
        toast.success("New code sent by SMS");
      }
    },
    onError: (err) => toast.error(getErr(err, "Unable to send code.")),
  });
}

// ── Ownership transfer ────────────────────────────────────────────────────
export function useOfferOwnership(farmId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: OfferOwnershipInput) => {
      const env = await apiClient.post<OwnershipOfferView>(
        `/farms/${farmId}/members/transfer-ownership`,
        input,
      );
      return env.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: memberKeys.pendingTransfer(farmId) });
      toast.success("Ownership offer sent");
    },
    onError: (err) =>
      toast.error(getErr(err, "Unable to offer ownership.")),
  });
}

export function useCancelTransfer(farmId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (transferId: string) => {
      await apiClient.delete(
        `/farms/${farmId}/members/transfer-ownership/${transferId}`,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: memberKeys.pendingTransfer(farmId) });
      toast.success("Ownership offer cancelled");
    },
    onError: (err) =>
      toast.error(getErr(err, "Unable to cancel offer.")),
  });
}

export function useAcceptTransfer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (transferId: string) => {
      const env = await apiClient.post<OwnershipTransferAcceptResult>(
        `/users/me/ownership-transfers/${transferId}/accept`,
      );
      return env.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: memberKeys.all });
      qc.invalidateQueries({ queryKey: memberKeys.incomingTransfers() });
      toast.success("You are now the owner");
    },
    onError: (err) => toast.error(getErr(err, "Unable to accept offer.")),
  });
}

export function useDeclineTransfer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (transferId: string) => {
      await apiClient.post(
        `/users/me/ownership-transfers/${transferId}/decline`,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: memberKeys.incomingTransfers() });
      toast.success("Offer declined");
    },
    onError: (err) => toast.error(getErr(err, "Unable to decline offer.")),
  });
}
export function useMemberAudit(
  farmId: string,
  limit = 50,
  offset = 0,
) {
  return useQuery({
    queryKey: [...memberKeys.all, farmId, "audit", { limit, offset }],
    queryFn: async () => {
      const env = await apiClient.get<{
        items: MemberAuditEntry[];
        total: number;
      }>(`/farms/${farmId}/members/audit`, { limit, offset });
      return env.data;
    },
    enabled: !!farmId,
    staleTime: 30 * 1000,
  });
}