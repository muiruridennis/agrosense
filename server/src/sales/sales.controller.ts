import {
  applyDecorators,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthenticationGuard } from '../auth/guards/jwt-authentication.guard';
import { FarmRoleGuard, RequiredRoles } from '../auth/guards/roles.guard';
import type { RequestWithUser } from '../auth/interfaces/request-with-user.interface';
import { FarmMemberRole } from '../farm-members/entities/farm-member.entity';
import { AcknowledgementsService } from './acknowledgements/acknowledgements.service';
import { BuyersService, parseBuyerFilters } from './buyers/buyers.service';
import {
  ConfirmAcknowledgementDto,
  ManualAcknowledgementDto,
} from './dtos/acknowledgement.dto';
import { CreateBuyerDto, UpdateBuyerDto } from './dtos/buyer.dto';
import { RecordSalePaymentDto } from './dtos/sale-payment.dto';
import { CreateSaleDto, UpdateSaleDto, VoidSaleDto } from './dtos/sale.dto';
import { ReceiptsService } from './receipts/receipts.service';
import { parseSaleFilters, SalesService } from './sales.service';
import { parseBoolParam } from './utils/sales.utils';

/** Money is sensitive: workers have no sales access at all (same rule as Finance). */
const ManagerOrOwner = () =>
  applyDecorators(
    UseGuards(FarmRoleGuard),
    RequiredRoles(FarmMemberRole.MANAGER, FarmMemberRole.OWNER),
  );

type Q = Record<string, string | undefined>;

/**
 * Everything the frontend needs about a sale lives here, including payments
 * (Sales delegates the money to Finance). Static routes (buyers) come before
 * the ':id' routes on purpose.
 */
@Controller('farms/:farmId/sales')
@UseGuards(JwtAuthenticationGuard)
export class SalesController {
  constructor(
    private readonly sales: SalesService,
    private readonly buyers: BuyersService,
    private readonly acks: AcknowledgementsService,
    private readonly receipts: ReceiptsService,
  ) {}

  // ───────────────────────────── Buyers ─────────────────────────────

  @Post('buyers')
  @ManagerOrOwner()
  createBuyer(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Req() req: RequestWithUser,
    @Body() dto: CreateBuyerDto,
  ) {
    return this.buyers.create(farmId, req.user.id, dto);
  }

  /** ?search&includeArchived&limit&offset */
  @Get('buyers')
  @ManagerOrOwner()
  listBuyers(@Param('farmId', ParseUUIDPipe) farmId: string, @Query() q: Q) {
    return this.buyers.list(farmId, parseBuyerFilters(q));
  }

  @Get('buyers/:buyerId')
  @ManagerOrOwner()
  getBuyer(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('buyerId', ParseUUIDPipe) buyerId: string,
  ) {
    return this.buyers.get(farmId, buyerId);
  }

  @Patch('buyers/:buyerId')
  @ManagerOrOwner()
  updateBuyer(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('buyerId', ParseUUIDPipe) buyerId: string,
    @Req() req: RequestWithUser,
    @Body() dto: UpdateBuyerDto,
  ) {
    return this.buyers.update(farmId, req.user.id, buyerId, dto);
  }

  /** Buyers are never deleted: old sales and receipts still point at them. */
  @Post('buyers/:buyerId/archive')
  @HttpCode(200)
  @ManagerOrOwner()
  archiveBuyer(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('buyerId', ParseUUIDPipe) buyerId: string,
    @Req() req: RequestWithUser,
  ) {
    return this.buyers.setArchived(farmId, req.user.id, buyerId, true);
  }

  @Post('buyers/:buyerId/unarchive')
  @HttpCode(200)
  @ManagerOrOwner()
  unarchiveBuyer(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('buyerId', ParseUUIDPipe) buyerId: string,
    @Req() req: RequestWithUser,
  ) {
    return this.buyers.setArchived(farmId, req.user.id, buyerId, false);
  }

  // ───────────────────────────── Sales ─────────────────────────────

  /** Record a sale. Include `payment` if (part of it) was paid at the time. */
  @Post()
  @ManagerOrOwner()
  createSale(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Req() req: RequestWithUser,
    @Body() dto: CreateSaleDto,
  ) {
    return this.sales.createSale(farmId, req.user.id, dto);
  }

  /** ?from&to&category&buyerId&search&includeVoided&limit&offset */
  @Get()
  @ManagerOrOwner()
  listSales(@Param('farmId', ParseUUIDPipe) farmId: string, @Query() q: Q) {
    return this.sales.listSales(farmId, parseSaleFilters(q));
  }

  @Get(':id')
  @ManagerOrOwner()
  getSale(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.sales.getSale(farmId, id);
  }

  /** Not allowed once the buyer has confirmed (except notes). */
  @Patch(':id')
  @ManagerOrOwner()
  updateSale(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestWithUser,
    @Body() dto: UpdateSaleDto,
  ) {
    return this.sales.updateSale(farmId, req.user.id, id, dto);
  }

  /** Payments must be voided first. */
  @Post(':id/void')
  @HttpCode(200)
  @ManagerOrOwner()
  voidSale(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestWithUser,
    @Body() dto: VoidSaleDto,
  ) {
    return this.sales.voidSale(farmId, req.user.id, id, dto.reason);
  }

  // ───────────────────────────── Payments ─────────────────────────────

  /** ?includeVoided=true */
  @Get(':id/payments')
  @ManagerOrOwner()
  listPayments(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() q: Q,
  ) {
    return this.sales.listPayments(farmId, id, parseBoolParam(q.includeVoided));
  }

  /** Receive (part) payment for a sale. Rejects overpayment and duplicate references. */
  @Post(':id/payments')
  @ManagerOrOwner()
  recordPayment(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestWithUser,
    @Body() dto: RecordSalePaymentDto,
  ) {
    return this.sales.recordPayment(farmId, req.user.id, id, dto);
  }

  @Post(':id/payments/:paymentId/void')
  @HttpCode(200)
  @ManagerOrOwner()
  voidPayment(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('paymentId', ParseUUIDPipe) paymentId: string,
    @Req() req: RequestWithUser,
    @Body() dto: VoidSaleDto,
  ) {
    return this.sales.voidPayment(
      farmId,
      req.user.id,
      id,
      paymentId,
      dto.reason,
    );
  }

  // ─────────────────── Buyer confirmation and receipt ───────────────────

  /** SMS the buyer the sale terms plus a one-time code. */
  @Post(':id/acknowledgement/request')
  @HttpCode(200)
  @ManagerOrOwner()
  requestAcknowledgement(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestWithUser,
  ) {
    return this.acks.requestCode(farmId, req.user.id, id);
  }

  /** Enter the 6-digit code the buyer read out. Locks the sale's terms. */
  @Post(':id/acknowledgement/confirm')
  @HttpCode(200)
  @ManagerOrOwner()
  confirmAcknowledgement(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestWithUser,
    @Body() dto: ConfirmAcknowledgementDto,
  ) {
    return this.acks.confirmWithCode(farmId, req.user.id, id, dto.code);
  }

  /** Weaker: the farm attests (e.g. signed paper copy). Also locks the terms. */
  @Post(':id/acknowledgement/manual')
  @HttpCode(200)
  @ManagerOrOwner()
  confirmAcknowledgementManually(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestWithUser,
    @Body() dto: ManualAcknowledgementDto,
  ) {
    return this.acks.confirmManually(farmId, req.user.id, id, dto.note);
  }

  @Get(':id/acknowledgement')
  @ManagerOrOwner()
  getAcknowledgement(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.acks.getStatus(farmId, id);
  }

  /** Receipt PDF, generated on request from the sale and Finance's payments. Read only. */
  @Get(':id/receipt.pdf')
  @ManagerOrOwner()
  async getReceipt(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const { filename, buffer } = await this.receipts.generate(farmId, id);
    return new StreamableFile(buffer, {
      type: 'application/pdf',
      disposition: `attachment; filename="${filename}"`,
      length: buffer.length,
    });
  }
}
