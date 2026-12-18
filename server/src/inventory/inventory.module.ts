import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FarmsModule } from '../farms/farms.module';
import { UsersModule } from '../users/users.module';
import { FarmMembersModule } from '../farm-members/farm-members.module';

import { InventoryService } from './inventory.service';
import { InventoryController } from './inventory.controller';
import {
  CurrentStock,
  StockAdjustment,
  StockAlert,
  StockConsumption,
  StockItem,
  StockLot,
  StockPurchase,
} from './index';

/**
 * Requires EventEmitterModule.forRoot() in AppModule (already needed for the
 * existing event emits).
 *
 * FarmsModule / UsersModule / FarmMembersModule are kept because the guards
 * used by the controller (JwtAuthenticationGuard, FarmAccessGuard,
 * FarmRoleGuard) are resolved in this module's context. The service itself no
 * longer needs them, so prune any your guards don't depend on.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      StockItem,
      StockPurchase,
      StockLot,
      StockConsumption,
      StockAdjustment,
      CurrentStock,
      StockAlert,
    ]),
    FarmsModule,
    UsersModule,
    FarmMembersModule,
  ],
  providers: [InventoryService],
  controllers: [InventoryController],
  exports: [InventoryService],
})
export class InventoryModule {}
