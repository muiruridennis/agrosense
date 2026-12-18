import { Injectable } from '@nestjs/common';

export interface SmsTemplate {
  message: string;
}

@Injectable()
export class SmsTemplatesService {
  phoneVerification(code: string): SmsTemplate {
    return {
      message: `Your AgroSense verification code is ${code}. It expires in 10 minutes. Do not share this code.`,
    };
  }

  phoneChange(code: string): SmsTemplate {
    return {
      message: `Your AgroSense phone change verification code is ${code}. It expires in 10 minutes. Do not share this code.`,
    };
  }

  securityAlert(message: string): SmsTemplate {
    return {
      message: `AgroSense security alert: ${message}`,
    };
  }

  farmNotification(message: string): SmsTemplate {
    return {
      message: `AgroSense: ${message}`,
    };
  }
}
