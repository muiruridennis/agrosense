import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AcknowledgementsService } from './acknowledgements/acknowledgements.service';
import { BuyersService } from './buyers/buyers.service';
import {
  Buyer,
  Sale,
  SaleAcknowledgement,
  SaleLine,
  SalesAuditLog,
  SalesSettings,
} from './entities';
import { BUYER_SMS_PORT, UnwiredBuyerSmsAdapter } from './ports/buyer-sms.port';
import {
  SALE_SETTLEMENT_PORT,
  SaleSettlementRegistry,
} from './ports/sale-settlement.port';
import {
  SALE_FULFILMENT_PORT,
  SaleFulfilmentRegistry,
} from './ports/sale-fulfilment.port';
import { ReceiptsService } from './receipts/receipts.service';
import { SalesController } from './sales.controller';
import { SalesService } from './sales.service';
import { FarmMembersModule } from '../farm-members/farm-members.module';

/**
 * Sales depends on nobody: not Finance, not Dispatch, not Flock.
 * Finance imports this module, listens to its SaleChanged event and registers
 * its settlement adapter with SaleSettlementRegistry when it boots.
 *
 * Needs in AppModule: EventEmitterModule.forRoot() (Finance already needs it).
 * Guards: SalesController uses the same JwtAuthenticationGuard and
 * FarmRoleGuard as FinanceController. If those guards need modules imported
 * (the Finance module imports FarmsModule, UsersModule and FarmMembersModule
 * "for the guards"), import the same ones here.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Buyer,
      Sale,
      SaleLine,
      SaleAcknowledgement,
      SalesSettings,
      SalesAuditLog,
    ]),
    FarmMembersModule,
  ],
  controllers: [SalesController],
  providers: [
    SalesService,
    BuyersService,
    AcknowledgementsService,
    ReceiptsService,
    SaleSettlementRegistry,
    { provide: SALE_SETTLEMENT_PORT, useExisting: SaleSettlementRegistry },
    SaleFulfilmentRegistry,
    { provide: SALE_FULFILMENT_PORT, useExisting: SaleFulfilmentRegistry },
    // Replace with the notifications-backed adapter once wired.
    { provide: BUYER_SMS_PORT, useClass: UnwiredBuyerSmsAdapter },
  ],
  exports: [
    SalesService,
    BuyersService,
    AcknowledgementsService,
    SaleSettlementRegistry,
    SaleFulfilmentRegistry,
  ],
})
export class SalesModule {}
