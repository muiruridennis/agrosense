
export interface SmsMessage {
  to: string;
  message: string;
  senderId?: string;
  metadata?: Record<string, unknown>;
}

export interface SmsSendResult {
  success: boolean;
  provider: string;
  providerMessageId?: string;
  recipient: string;
  acceptedAt?: Date;
  error?: string;
}

export interface SmsProviderHealth {
  configured: boolean;
  provider: string;
  message: string;
}

export interface SmsProvider {
  send(message: SmsMessage): Promise<SmsSendResult>;

  getHealth(): Promise<SmsProviderHealth>;
}
