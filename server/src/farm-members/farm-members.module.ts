// farm-members/farm-members.module.ts

import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FarmMember } from './entities/farm-member.entity';
import { FarmMemberEvent } from './entities/farm-member-event.entity';
import { FarmOwnershipTransfer } from './entities/farm-ownership-transfer.entity';
import { FarmMembersService } from './farm-members.service';
import { FarmOwnershipService } from './farm-ownership.service';
import { MemberAudit } from './member-audit.service';
import {
  FarmMembersController,
  UserFarmsController,
} from './farm-members.controller';
import { UsersModule } from '../users/users.module';
import { FarmsModule } from '../farms/farms.module';
import { SmsModule } from '../sms/sms.module';
import { SmsMemberNotifier } from './adapters/sms-member-notifier';
import { MEMBER_NOTIFIER } from './ports/member-ports'; 

/**
 * Optional capabilities (see ports/member-ports.ts). Bind them here to enable
 * SMS delivery of login codes and owner re-authentication, e.g.:
 *
 *   providers: [
 *     ...,
 *     { provide: MEMBER_NOTIFIER, useClass: SmsMemberNotifier },   // wraps your Africa's Talking channel
 *     { provide: OWNER_REAUTH,   useClass: PasswordOwnerReauth },  // wraps your password check
 *   ]
 *
 * Without MEMBER_NOTIFIER, delivery "sms" is refused with a clear 503 and only
 * "handover" works. Without OWNER_REAUTH, the two-step offer/accept is the
 * safeguard on ownership transfers.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      FarmMember,
      FarmMemberEvent,
      FarmOwnershipTransfer,
    ]),
    forwardRef(() => FarmsModule),
    forwardRef(() => UsersModule),
    SmsModule,
  ],
  controllers: [FarmMembersController, UserFarmsController],
  providers: [
    FarmMembersService,
    FarmOwnershipService,
    MemberAudit,
    SmsMemberNotifier,
    {
      provide: MEMBER_NOTIFIER,
      useExisting: SmsMemberNotifier,
    },
  ],
  exports: [FarmMembersService, FarmOwnershipService],
})
export class FarmMembersModule {}
