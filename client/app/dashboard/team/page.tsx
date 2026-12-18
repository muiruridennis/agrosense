"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Users, UserPlus, History, UserCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useScope } from "@/lib/hooks/useScope";
import { useMembers } from "@/lib/hooks/useFarmMembers";
import { apiClient } from "@/lib/api/client";
import {
  CreateMemberResult,
  FarmMember,
  FarmMemberRole,
} from "@/types/farm-members";
import { MemberTable } from "./components/member-table";
import { InviteMemberDialog } from "./components/invite-member-dialog";
import { HandoverCodeModal } from "./components/handover-code-modal";
import { ChangeRoleDialog } from "./components/change-role-dialog";
import { RemoveMemberDialog } from "./components/remove-member-dialog";
import { SendCodeDialog } from "./components/send-code-dialog";
import { OwnershipOfferDialog } from "./components/ownership-offer-dialog";
import { PendingTransferBanner } from "./components/pending-transfer-banner";
import { AuditLog } from "./components/audit-log";
import type { MemberAction } from "./components/member-row";

type Tab = "members" | "audit";

export default function TeamPage() {
  const { farmId } = useScope();
  const [tab, setTab] = useState<Tab>("members");

  const q = useMembers(farmId ?? "");

  // Viewer identity
  const me = useQuery({
    queryKey: ["auth", "currentuser"],
    queryFn: async () => {
      const env = await apiClient.get<{ id: string }>("/auth/currentuser");
      return env.data;
    },
    staleTime: 5 * 60 * 1000,
  });

  const viewerUserId = me.data?.id ?? "";
  const viewerMembership = q.data?.items.find(
    (m) => m.userId === viewerUserId,
  );
  const viewerRole = viewerMembership?.role ?? FarmMemberRole.WORKER;

  // Dialog state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [handoverResult, setHandoverResult] =
    useState<CreateMemberResult | null>(null);
  const [changeRoleFor, setChangeRoleFor] = useState<FarmMember | null>(null);
  const [removeFor, setRemoveFor] = useState<FarmMember | null>(null);
  const [sendCodeFor, setSendCodeFor] = useState<FarmMember | null>(null);
  const [ownershipOfferFor, setOwnershipOfferFor] =
    useState<FarmMember | null>(null);
  const [ownershipOfferOpen, setOwnershipOfferOpen] = useState(false);

  const canInvite =
    viewerRole === FarmMemberRole.OWNER ||
    viewerRole === FarmMemberRole.MANAGER;

  const handleAction = (action: MemberAction, member: FarmMember) => {
    switch (action) {
      case "change-role":
        setChangeRoleFor(member);
        break;
      case "remove":
        setRemoveFor(member);
        break;
      case "send-code":
        setSendCodeFor(member);
        break;
      case "transfer-ownership":
        setOwnershipOfferFor(member);
        setOwnershipOfferOpen(true);
        break;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-background-subtle text-foreground-muted">
            <Users className="size-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold">Team</h1>
            <p className="mt-1 max-w-2xl text-sm text-foreground-muted">
              Manage who has access to this farm and what they can do.
            </p>
          </div>
        </div>
        {canInvite && tab === "members" && (
          <Button size="sm" onClick={() => setInviteOpen(true)}>
            <UserPlus className="mr-1.5 size-4" />
            Invite member
          </Button>
        )}
      </div>

      {/* Pending transfer banner */}
      {viewerRole === FarmMemberRole.OWNER && (
        <PendingTransferBanner farmId={farmId ?? ""} />
      )}

      {/* Tabs */}
      <div className="border-b border-border">
        <div className="flex gap-1">
          <TabButton
            active={tab === "members"}
            onClick={() => setTab("members")}
            icon={UserCircle2}
            label="Members"
            count={q.data?.total}
          />
          <TabButton
            active={tab === "audit"}
            onClick={() => setTab("audit")}
            icon={History}
            label="Audit log"
          />
        </div>
      </div>

      {/* Content */}
      {tab === "members" ? (
        <>
          {q.data && (
            <p className="text-sm text-foreground-muted">
              <span className="font-medium text-foreground">
                {q.data.total} {q.data.total === 1 ? "member" : "members"}
              </span>
              {" · "}
              {Object.entries(
                q.data.items.reduce(
                  (acc, m) => {
                    acc[m.role] = (acc[m.role] ?? 0) + 1;
                    return acc;
                  },
                  {} as Record<string, number>,
                ),
              )
                .map(([role, count]) => {
                  const label =
                    role === FarmMemberRole.OWNER
                      ? "owner"
                      : role === FarmMemberRole.MANAGER
                        ? "manager"
                        : "worker";
                  return `${count} ${label}${count === 1 ? "" : "s"}`;
                })
                .join(" · ")}
            </p>
          )}

          <MemberTable
            members={q.data?.items ?? []}
            loading={q.isLoading}
            viewerUserId={viewerUserId}
            viewerRole={viewerRole}
            onAction={handleAction}
          />
        </>
      ) : (
        <AuditLog
          farmId={farmId ?? ""}
          members={q.data?.items ?? []}
          loading={q.isLoading}
        />
      )}

      {/* Dialogs */}
      <InviteMemberDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        farmId={farmId ?? ""}
        onHandover={(result) => setHandoverResult(result)}
      />
      <HandoverCodeModal
        result={handoverResult}
        onClose={() => setHandoverResult(null)}
      />
      <ChangeRoleDialog
        member={changeRoleFor}
        onOpenChange={(o) => !o && setChangeRoleFor(null)}
        farmId={farmId ?? ""}
      />
      <RemoveMemberDialog
        member={removeFor}
        onOpenChange={(o) => !o && setRemoveFor(null)}
        farmId={farmId ?? ""}
      />
      <SendCodeDialog
        member={sendCodeFor}
        onOpenChange={(o) => !o && setSendCodeFor(null)}
        farmId={farmId ?? ""}
        onHandover={(result) => setHandoverResult(result)}
      />
      <OwnershipOfferDialog
        open={ownershipOfferOpen}
        onOpenChange={setOwnershipOfferOpen}
        farmId={farmId ?? ""}
        memberName={ownershipOfferFor?.user.fullName}
        memberPhone={ownershipOfferFor?.user.phoneNumber}
      />
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        relative flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium transition-colors
        ${
          active
            ? "text-foreground"
            : "text-foreground-muted hover:text-foreground"
        }
      `}
    >
      <Icon className="size-4" />
      {label}
      {count !== undefined && count > 0 && (
        <span
          className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
            active
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-foreground-muted"
          }`}
        >
          {count}
        </span>
      )}
      {active && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-px h-0.5 bg-primary"
        />
      )}
    </button>
  );
}