// farm-members/adapters/sms-member-notifier.ts
import { Injectable, Logger } from '@nestjs/common';
import type { MemberNotifier } from '../ports/member-ports';
import { SmsService } from '../../sms/sms.service';

@Injectable()
export class SmsMemberNotifier implements MemberNotifier {
  private readonly logger = new Logger(SmsMemberNotifier.name);

  constructor(private readonly sms: SmsService) {}

  async sendLoginCode({
    phone,
    code,
    expiresAt,
    invitedByName,
  }: {
    phone: string;
    code: string;
    expiresAt: Date;
    invitedByName?: string;
  }): Promise<void> {
    const from = invitedByName
      ? `${invitedByName} added you`
      : 'You were added';
    const hours = Math.max(
      1,
      Math.round((expiresAt.getTime() - Date.now()) / (60 * 60 * 1000)),
    );

    // ~150 chars — fits in one SMS
    const message =
      `AgroSense: ${from} to a farm. Login code: ${code}. ` +
      `Valid ${hours}h. Do not share.`;

    await this.sms.send({ to: phone, message });
  }

  async sendOwnershipOffer({
    phone,
    farmId: _farmId,
    expiresAt,
  }: {
    phone: string;
    farmId: string;
    expiresAt: Date;
  }): Promise<void> {
    const hours = Math.max(
      1,
      Math.round((expiresAt.getTime() - Date.now()) / (60 * 60 * 1000)),
    );

    const message =
      `AgroSense: You have a farm ownership offer waiting. ` +
      `Open the app to accept or decline. Expires in ${hours}h.`;

    await this.sms.send({ to: phone, message });
  }
}
