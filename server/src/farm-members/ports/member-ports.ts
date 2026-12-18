// farm-members/ports/member-ports.ts
//
// Two OPTIONAL capabilities the members module needs from elsewhere. Bind them in
// FarmMembersModule providers; without them the module still works, with
// clearly stated limits:
//
//   MEMBER_NOTIFIER  - sends login codes and ownership offers by SMS. Without it,
//                      delivery 'sms' is refused (503) and only 'handover' works.
//   OWNER_REAUTH     - verifies the owner's password before offering ownership.
//                      Without it, the two-step offer/accept is the only safeguard.

export interface MemberNotifier {
  /** Send the (already formatted) one-time login code to the member's phone. */
  sendLoginCode(input: {
    phone: string;
    code: string;
    expiresAt: Date;
    invitedByName?: string;
  }): Promise<void>;

  /** Tell the recipient an ownership offer is waiting for them. */
  sendOwnershipOffer(input: { phone: string; farmId: string; expiresAt: Date }): Promise<void>;
}

export interface OwnerReauth {
  verifyPassword(userId: string, password: string): Promise<boolean>;
}

export const MEMBER_NOTIFIER = Symbol('MEMBER_NOTIFIER');
export const OWNER_REAUTH = Symbol('OWNER_REAUTH');