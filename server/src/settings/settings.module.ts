import { Module } from '@nestjs/common';
import { SettingsController } from './settings.controller';
import { SettingsService } from './settings.service';
import { UsersModule } from '../users/users.module';
import { FarmsModule } from '../farms/farms.module';
import { FarmMembersModule } from '../farm-members/farm-members.module';
import { NotificationModule } from '../notifications/notifications.module';
import { SmsModule } from '../sms/sms.module';
import { PhoneChangeService } from './phone-change.service';

@Module({
  imports: [UsersModule, FarmsModule, FarmMembersModule, NotificationModule,   SmsModule],
  controllers: [SettingsController],
  providers: [SettingsService, PhoneChangeService],
  exports: [SettingsService],
})
export class SettingsModule {}
