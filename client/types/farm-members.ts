// types/farm-members.ts

export enum FarmMemberRole {
  OWNER = "owner",
  MANAGER = "manager",
  WORKER = "worker",
}

export type MemberStatus =
  | "active"
  | "pending-login"
  | "expired-code"
  | "locked";

export interface FarmMemberUser {
  id: string;
  fullName: string;
  phoneNumber: string; // may be masked
}

export interface FarmMember {
  id: string;
  userId: string;
  farmId: string;
  role: FarmMemberRole;
  status: MemberStatus;
  joinedAt: string | null;
  notes: string | null;
  user: FarmMemberUser;
}

export type CodeDelivery =
  | "sms"
  | "sms_failed"
  | "handover"
  | "not_required"
  | "blocked"
  | "recently_sent";

export interface CreateMemberInput {
  name: string;
  phone: string;
  role: FarmMemberRole;
  delivery?: "sms" | "handover";
  notes?: string;
}

export interface CreateMemberResult {
  member: FarmMember;
  loginCode: { code: string; expiresAt: string } | null;
  delivery: CodeDelivery;
  message: string;
}

export interface RegenerateCodeResult {
  delivery: CodeDelivery;
  loginCode: { code: string; expiresAt: string } | null;
  expiresAt: string | null;
  message: string;
}

export interface MemberSummary {
  total: number;
  byRole: Record<FarmMemberRole, number>;
}

export interface MemberListResult {
  items: FarmMember[];
  total: number;
}

export interface UpdateMemberInput {
  role?: FarmMemberRole.MANAGER | FarmMemberRole.WORKER;
  notes?: string;
}

// ── Ownership transfer ────────────────────────────────────────────────────
export type OwnershipTransferStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "cancelled"
  | "expired";

export interface OwnershipOfferView {
  id: string;
  farmId: string;
  status: OwnershipTransferStatus;
  expiresAt: string;
  toUserId: string;
  toPhone: string; // masked
  toName: string | null;
}

export interface IncomingOwnershipOffer {
  id: string;
  farmId: string;
  fromName: string | null;
  expiresAt: string;
}

export interface OfferOwnershipInput {
  phone: string;
  password?: string;
}

export interface OwnershipTransferAcceptResult {
  newOwner: FarmMember;
  oldOwner: FarmMember;
}
// ── Audit log ─────────────────────────────────────────────────────────────
export type MemberAuditAction =
  | "member.added"
  | "member.reactivated"
  | "member.role_changed"
  | "member.notes_changed"
  | "member.removed"
  | "login_code.issued"
  | "ownership.offered"
  | "ownership.accepted"
  | "ownership.declined"
  | "ownership.cancelled";

export interface MemberAuditEntry {
  id: string;
  farmId: string;
  actorUserId: string | null;
  targetUserId: string | null;
  memberId: string | null;
  action: MemberAuditAction;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  reason: string | null;
  createdAt: string;
}