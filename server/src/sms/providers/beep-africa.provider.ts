
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  SmsMessage,
  SmsProvider,
  SmsProviderHealth,
  SmsSendResult,
} from '../sms.interfaces';

@Injectable()
export class BeepAfricaProvider implements SmsProvider {
  constructor(private readonly configService: ConfigService) {}

  async send(message: SmsMessage): Promise<SmsSendResult> {
    const configured = this.isConfigured();

    if (!configured) {
      return {
        success: false,
        provider: 'beep-africa',
        recipient: message.to,
        error: 'Beep Africa is not configured yet.',
      };
    }

    // TODO:
    // Implement after obtaining and verifying Beep Africa's
    // official API documentation.
    //
    // Confirm:
    // - Authentication mechanism
    // - API endpoint
    // - Request payload
    // - Sender ID
    // - Response structure
    // - Delivery report support

    throw new Error(
      'Beep Africa API integration has not been implemented.',
    );
  }

  async getHealth(): Promise<SmsProviderHealth> {
    return {
      configured: this.isConfigured(),
      provider: 'beep-africa',
      message: this.isConfigured()
        ? 'Beep Africa credentials are present. API connectivity has not been verified.'
        : 'Beep Africa credentials are not configured.',
    };
  }

  private isConfigured(): boolean {
    return Boolean(
      this.configService.get<string>('BEEP_AFRICA_API_KEY') &&
      this.configService.get<string>('BEEP_AFRICA_API_SECRET'),
    );
  }
}
