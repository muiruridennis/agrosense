import { Injectable, ServiceUnavailableException } from '@nestjs/common';

export const BUYER_SMS_PORT = Symbol('BUYER_SMS_PORT');

/**
 * How Finance sends a text to a buyer. Buyers are not system users, so this
 * takes a raw E.164 phone number, not a user id. Implementations must not log
 * the message text: it contains a one-time code.
 */
export interface BuyerSmsPort {
  send(phoneE164: string, text: string): Promise<void>;
}

/**
 * Default until the real adapter (backed by the notifications service) is
 * wired. It fails loudly on purpose: a fake that pretended to send would leave
 * the farmer waiting for a code that never arrives.
 */
@Injectable()
export class UnwiredBuyerSmsAdapter implements BuyerSmsPort {
  async send(): Promise<void> {
    throw new ServiceUnavailableException(
      'Sending SMS to buyers is not connected yet.',
    );
  }
}