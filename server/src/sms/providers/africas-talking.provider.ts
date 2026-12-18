
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  SmsMessage,
  SmsProvider,
  SmsProviderHealth,
  SmsSendResult,
} from './sms-provider.interface';

const africastalking = require('africastalking');

@Injectable()
export class AfricasTalkingProvider implements SmsProvider {
  private readonly logger = new Logger(AfricasTalkingProvider.name);

  private readonly client: any;
  private readonly senderId: string;
  private readonly configured: boolean;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>(
      'AFRICAS_TALKING_API_KEY',
    );

    const username = this.configService.get<string>(
      'AFRICAS_TALKING_USERNAME',
    );

    this.senderId =
      this.configService.get<string>(
        'AFRICAS_TALKING_SENDER_ID',
        '',
      ) ?? '';

    this.configured = Boolean(apiKey && username);

    if (this.configured) {
      this.client = africastalking({
        apiKey,
        username,
      });
    }
  }

  /**
   * New SmsProvider interface implementation.
   */
  async send(message: SmsMessage): Promise<SmsSendResult> {
    if (!this.configured || !this.client) {
      return {
        success: false,
        provider: 'africas-talking',
        recipient: message.to,
        error: 'Africa\'s Talking is not configured.',
      };
    }

    try {
      const result = await this.sendOnce({
        to: message.to,
        message: message.message,
        senderId: message.senderId,
      });

      return {
        success: true,
        provider: 'africas-talking',
        recipient: message.to,
        providerMessageId: result.messageId,
        acceptedAt: new Date(),
      };
    } catch (error) {
      this.logger.error(
        'Africa\'s Talking failed to accept SMS.',
        error instanceof Error ? error.message : undefined,
      );

      return {
        success: false,
        provider: 'africas-talking',
        recipient: message.to,
        error: 'SMS provider rejected or failed to process the request.',
      };
    }
  }

  /**
   * New SmsProvider interface implementation.
   *
   * This checks local configuration only.
   * It does not make a network request.
   */
  async getHealth(): Promise<SmsProviderHealth> {
    return {
      configured: this.configured,
      provider: 'africas-talking',
      message: this.configured
        ? 'Africa\'s Talking credentials are configured.'
        : 'Africa\'s Talking credentials are missing.',
    };
  }

  /**
   * Legacy method retained for existing references.
   */
  async sendSms(data: {
    to: string;
    message: string;
  }): Promise<{
    messageId: string;
    status: string;
  }> {
    return this.sendOnce(data);
  }

  /**
   * Legacy bulk sending method.
   *
   * Retries are deliberately excluded to avoid
   * duplicate SMS after ambiguous provider failures.
   */
  async sendBulk(data: {
    to: string[];
    message: string;
  }): Promise<{
    success: number;
    failed: number;
    results: Array<{
      recipient: string;
      messageId?: string;
      status?: string;
      error?: string;
    }>;
  }> {
    const results: Array<{
      recipient: string;
      messageId?: string;
      status?: string;
      error?: string;
    }> = [];

    for (const recipient of data.to) {
      try {
        const result = await this.sendOnce({
          to: recipient,
          message: data.message,
        });

        results.push({
          recipient,
          messageId: result.messageId,
          status: result.status,
        });
      } catch {
        results.push({
          recipient,
          error: 'SMS delivery request failed.',
        });
      }
    }

    const success = results.filter((r) => !r.error).length;

    return {
      success,
      failed: results.length - success,
      results,
    };
  }

  /**
   * Legacy account balance method.
   */
  async checkBalance(): Promise<{
    balance: string;
    currency: string;
  }> {
    this.ensureConfigured();

    const result = await this.client.Account.fetchBalance();

    return {
      balance: result.balance,
      currency: result.currency || 'KES',
    };
  }

  /**
   * Legacy account details method.
   */
  async getUserDetails(): Promise<any> {
    this.ensureConfigured();

    return this.client.Account.fetchUser();
  }

  /**
   * Actual Africa's Talking SDK integration.
   */
  private async sendOnce(data: {
    to: string;
    message: string;
    senderId?: string;
  }): Promise<{
    messageId: string;
    status: string;
  }> {
    this.ensureConfigured();

    const payload: {
      to: string;
      message: string;
      from?: string;
    } = {
      to: data.to,
      message: data.message,
    };

    const senderId = data.senderId?.trim() || this.senderId.trim();

    if (senderId) {
      payload.from = senderId;
    }

    const result = await this.client.SMS.send(payload);

    const smsData = result?.SMSMessageData;

    if (!smsData) {
      throw new Error('Invalid Africa\'s Talking response.');
    }

    const recipient = smsData.Recipients?.[0];

    if (!recipient) {
      throw new Error(
        smsData.Message || 'No recipient returned by provider.',
      );
    }

    const status = String(recipient.status ?? 'Unknown');

    if (
      status.toLowerCase() !== 'success' &&
      status.toLowerCase() !== 'queued'
    ) {
      throw new Error(
        `Africa's Talking returned status: ${status}`,
      );
    }

    return {
      messageId: recipient.messageId ?? '',
      status,
    };
  }

  private ensureConfigured(): void {
    if (!this.configured || !this.client) {
      throw new Error(
        'Africa\'s Talking provider is not configured.',
      );
    }
  }
}
