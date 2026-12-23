import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { InventoryModule } from '../inventory/inventory.module';
import { SalesModule } from '../sales/sales.module';
import { DispatchController } from './controllers/dispatch.controller';
import { Dispatch, DispatchAuditLog, DispatchLine, DispatchSettings } from './entities';
import { SaleFulfilmentAdapter } from './integrations/sale-fulfilment.adapter';
import { SalesGateway } from './integrations/sales.gateway';
import { StockGateway } from './integrations/stock.gateway';
import { DispatchAuditService } from './services/dispatch-audit.service';
import { DispatchFulfilmentService } from './services/dispatch-fulfilment.service';
import { DispatchNumberService } from './services/dispatch-number.service';
import { DispatchService } from './services/dispatch.service';
import { FarmMembersModule } from '../farm-members/farm-members.module';

/**
 * Dependencies point one way: Dispatch imports Sales and Inventory, and those
 * never import Dispatch. Sales learns about deliveries through its
 * SaleFulfilmentPort, which SaleFulfilmentAdapter registers on boot.
 *
 * InventoryModule must export InventoryService. Same note as the others: if the
 * guards need modules (FarmsModule, UsersModule, FarmMembersModule), import them here.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Dispatch, DispatchLine, DispatchSettings, DispatchAuditLog]),
    InventoryModule,
    SalesModule,
    FarmMembersModule
  ],
  controllers: [DispatchController],
  providers: [
    DispatchService,
    DispatchNumberService,
    DispatchAuditService,
    DispatchFulfilmentService,
    SalesGateway,
    StockGateway,
    SaleFulfilmentAdapter,
  ],
  exports: [DispatchService],
})
export class DispatchModule {}
