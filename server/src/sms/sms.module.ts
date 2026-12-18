
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { SMS_PROVIDER } from './sms.constants';
import { SmsService } from './sms.service';
import { BeepAfricaProvider } from './providers/beep-africa.provider';
import { SmsTemplatesService } from './templates/sms-templates.service';

@Module({
  imports: [ConfigModule],
  providers: [
    SmsService,
    SmsTemplatesService,
    BeepAfricaProvider,
    {
      provide: SMS_PROVIDER,
      useExisting: BeepAfricaProvider,
    },
  ],
  exports: [
    SmsService,
    SmsTemplatesService,
  ],
})
export class SmsModule {}
