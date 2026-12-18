
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';

import { SMS_PROVIDER, SMS_DEFAULTS } from './sms.constants';

import type {
  SmsMessage,
  SmsProvider,
  SmsProviderHealth,
  SmsSendResult,
} from './sms.interfaces';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  constructor(
    @Inject(SMS_PROVIDER)
    private readonly provider: SmsProvider,
  ) {}

  async send(message: SmsMessage): Promise<SmsSendResult> {
    this.validateMessage(message);

    try {
      const result = await this.provider.send(message);

      if (!result.success) {
        this.logger.warn(
          `SMS provider rejected a message. Provider: ${result.provider}`,
        );

        return result;
      }

      this.logger.log(
        `SMS accepted by provider: ${result.provider}`,
      );

      return result;
    } catch (error) {
      this.logger.error(
        'SMS provider request failed.',
        error instanceof Error ? error.message : undefined,
      );

      throw new ServiceUnavailableException(
        'SMS delivery service is currently unavailable.',
      );
    }
  }

  async getHealth(): Promise<SmsProviderHealth> {
    return this.provider.getHealth();
  }

  private validateMessage(message: SmsMessage): void {
    if (!message) {
      throw new BadRequestException('SMS message is required.');
    }

    if (!message.to || !this.isValidE164(message.to)) {
      throw new BadRequestException(
        'A valid E.164 recipient phone number is required.',
      );
    }

    if (!message.message?.trim()) {
      throw new BadRequestException(
        'SMS message content is required.',
      );
    }

    if (
      message.message.length >
      SMS_DEFAULTS.MAX_MESSAGE_LENGTH
    ) {
      throw new BadRequestException(
        'SMS message exceeds the application message-length limit.',
      );
    }
  }

  private isValidE164(phoneNumber: string): boolean {
    return /^\+[1-9]\d{7,14}$/.test(phoneNumber);
  }
}
