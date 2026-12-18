import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FarmMembersModule } from '../farm-members/farm-members.module';
import { FarmsModule } from '../farms/farms.module';
import { UsersModule } from '../users/users.module';
// Adjust these three paths to match your project.
import { FlockModule } from '../flock/flock.module';
import { FlockRecordsModule } from '../flock-records/flock-records.module';
import { InventoryModule } from '../inventory/inventory.module';
// Adjust: must export TreatmentsService, and must not import FinanceModule.
import { HealthModule } from '../health/health.module';

import {
  BudgetLine,
  CostEntry,
  FinanceAuditLog,
  FinancePayment,
  FinanceSettings,
  RevenueEntry,
} from './entities';
import { FinanceController } from './finance.controller';
import { FinanceInsightsService } from './finance-insights.service';
import { FinanceReportsService } from './finance-reports.service';
import { FinanceService } from './finance.service';
import { FlockGateway } from './integrations/flock.gateway';
import {
  BUYER_SMS_PORT,
  UnwiredBuyerSmsAdapter,
} from './integrations/buyer-sms.port';
import { WithdrawalGateway } from './integrations/withdrawal.gateway';
import { InventoryEventsListener } from './integrations/inventory-events.listener';
import { SaleSettlementAdapter } from './integrations/sale-settlement.adapter';
import { SalesEventsListener } from './integrations/sales-events.listener';
import { SalesModule } from '../sales/sales.module';

/**
 * Dependencies point one way: Finance reads Flock/FlockRecords and listens to
 * Inventory and Sales events (Finance imports Sales; Sales never imports Finance). Those modules must not import FinanceModule.
 * Requires EventEmitterModule.forRoot() in AppModule (inventory already needs it).
 * FarmsModule/UsersModule/FarmMembersModule are here for the guards.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([

      CostEntry,
      RevenueEntry,
      FinancePayment,
      FinanceSettings,
      BudgetLine,
      FinanceAuditLog,
    ]),
    FarmsModule,
    UsersModule,
    FarmMembersModule,
    FlockModule,
    FlockRecordsModule,
    InventoryModule,
    HealthModule,
    SalesModule,
    SalesModule
  ],
  providers: [
    FinanceService,
    FinanceReportsService,
    FinanceInsightsService,
    FlockGateway,
    WithdrawalGateway,
    // Replace with the notifications-backed adapter once wired.
    { provide: BUYER_SMS_PORT, useClass: UnwiredBuyerSmsAdapter },
    InventoryEventsListener,
    // Sales: mirror sale events into the ledger, and answer Sales' questions about payments.
    SalesEventsListener,
    SaleSettlementAdapter,
  ],
  controllers: [FinanceController],
  exports: [FinanceService, FinanceReportsService],
})
export class FinanceModule {}
