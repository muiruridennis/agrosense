import { FarmMembersModule } from './../farm-members/farm-members.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DispatchController } from './controllers/dispatch.controller';

import { Dispatch } from './entities/dispatch.entity';
import { DispatchLine } from './entities/dispatch-line.entity';
import { DispatchSettings } from './entities/dispatch-settings.entity';
import { DispatchAuditLog } from './entities/dispatch-audit-log.entity';

import { DispatchService } from './services/dispatch.service';
import { DispatchNumberService } from './services/dispatch-number.service';
import { DispatchAuditService } from './services/dispatch-audit.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Dispatch,
      DispatchLine,
      DispatchSettings,
      DispatchAuditLog,
    ]),
    FarmMembersModule
  ],

  controllers: [DispatchController],

  providers: [DispatchService, DispatchNumberService, DispatchAuditService],

  exports: [DispatchService],
})
export class DispatchModule {}
