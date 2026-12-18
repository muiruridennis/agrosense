import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { InventoryService } from './inventory.service';
import {
  CreateStockAdjustmentDto,
  CreateStockConsumptionDto,
  CreateStockItemDto,
  CreateStockPurchaseDto,
  CurrentStockDto,
  ResolveStockAlertDto,
  StockAdjustmentDto,
  StockAlertDto,
  StockLotDto,
  StockStatusSummaryDto,
  UpdateStockItemDto,
  VoidStockRecordDto,
} from './dto/inventory.dto';
import {
  StockAdjustment,
  StockAlert,
  StockConsumption,
  StockItem,
  StockPurchase,
} from './index';
import { StockCategory, StockConsumptionSource } from './enums/stock.enums';
import { JwtAuthenticationGuard } from '../auth/guards/jwt-authentication.guard';
import type { RequestWithUser } from '../auth/interfaces/request-with-user.interface';
import { FarmAccessGuard } from '../auth/guards/farm-access.guard';
import { FarmRoleGuard, RequiredRoles } from '../auth/guards/roles.guard';
import { FarmMemberRole } from '../farm-members/entities/farm-member.entity';

/**
 * Role model:
 *  - Any farm member can read.
 *  - WORKER+ can record consumption (daily feed/vaccine use).
 *  - MANAGER/OWNER only: define items, record purchases (money), adjustments
 *    (write-offs), and void anything.
 */
@Controller('farms/:farmId/inventory')
@UseGuards(JwtAuthenticationGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  // ───────────────────────────────────────────────────────────────────────────
  // STOCK ITEMS
  // ───────────────────────────────────────────────────────────────────────────

  /** POST /farms/:farmId/inventory/items */
  @Post('items')
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(FarmMemberRole.MANAGER, FarmMemberRole.OWNER)
  createStockItem(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Body() dto: CreateStockItemDto,
  ): Promise<StockItem> {
    return this.inventoryService.createStockItem(farmId, dto);
  }

  /** GET /farms/:farmId/inventory/items?category=&includeInactive=true */
  @Get('items')
  @UseGuards(FarmAccessGuard)
  getStockItems(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Query('category') category?: StockCategory,
    @Query('includeInactive') includeInactive?: string,
  ): Promise<StockItem[]> {
    return this.inventoryService.getStockItems(
      farmId,
      category,
      includeInactive === 'true',
    );
  }

  /** PUT /farms/:farmId/inventory/items/:itemId */
  @Put('items/:itemId')
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(FarmMemberRole.MANAGER, FarmMemberRole.OWNER)
  updateStockItem(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Body() dto: UpdateStockItemDto,
  ): Promise<StockItem> {
    return this.inventoryService.updateStockItem(farmId, itemId, dto);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // PURCHASES (adds a lot; does not expense anything)
  // ───────────────────────────────────────────────────────────────────────────

  /** POST /farms/:farmId/inventory/purchases */
  @Post('purchases')
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(FarmMemberRole.MANAGER, FarmMemberRole.OWNER)
  recordPurchase(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Req() req: RequestWithUser,
    @Body() dto: CreateStockPurchaseDto,
  ): Promise<StockPurchase> {
    return this.inventoryService.recordPurchase(farmId, req.user.id, dto);
  }

  /** GET /farms/:farmId/inventory/purchases/:itemId?limit=50&offset=0 */
  @Get('purchases/:itemId')
  @UseGuards(FarmAccessGuard)
  getPurchases(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query('offset', new DefaultValuePipe(0), ParseIntPipe) offset: number,
  ): Promise<StockPurchase[]> {
    return this.inventoryService.getPurchases(farmId, itemId, limit, offset);
  }

  /** POST /farms/:farmId/inventory/purchases/:purchaseId/void (only if none of it was used) */
  @Post('purchases/:purchaseId/void')
  @HttpCode(200)
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(FarmMemberRole.MANAGER, FarmMemberRole.OWNER)
  voidPurchase(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('purchaseId', ParseUUIDPipe) purchaseId: string,
    @Req() req: RequestWithUser,
    @Body() dto: VoidStockRecordDto,
  ): Promise<StockPurchase> {
    return this.inventoryService.voidPurchase(farmId, req.user.id, purchaseId, dto.reason);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // CONSUMPTION
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * POST /farms/:farmId/inventory/consumption
   * Quantity is in the item's TRACKING unit (kg, dose...). Fails if there isn't
   * enough unexpired stock.
   */
  @Post('consumption')
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(FarmMemberRole.WORKER, FarmMemberRole.MANAGER, FarmMemberRole.OWNER)
  recordConsumption(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Req() req: RequestWithUser,
    @Body() dto: CreateStockConsumptionDto,
  ): Promise<StockConsumption> {
    return this.inventoryService.recordConsumption(farmId, req.user.id, dto);
  }

  /**
   * GET /farms/:farmId/inventory/consumption
   *     ?itemId=&flockId=&from=&to=&source=&includeVoided=&limit=&offset=
   * `from`/`to` are inclusive YYYY-MM-DD dates. `source` is manual,
   * flock_record, health_event or vaccination. Voided rows are included
   * unless `includeVoided=false`.
   */
  @Get('consumption')
  @UseGuards(FarmAccessGuard)
  getConsumptions(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Query('itemId') itemId: string | undefined,
    @Query('flockId') flockId: string | undefined,
    @Query('from') from: string | undefined,
    @Query('to') to: string | undefined,
    @Query('source') source: StockConsumptionSource | undefined,
    @Query('includeVoided') includeVoided: string | undefined,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query('offset', new DefaultValuePipe(0), ParseIntPipe) offset: number,
  ): Promise<StockConsumption[]> {
    return this.inventoryService.getConsumptions(farmId, {
      itemId,
      flockId,
      from,
      to,
      sourceType: source,
      includeVoided: includeVoided === 'false' ? false : undefined,
      limit,
      offset,
    });
  }

  /**
   * POST /farms/:farmId/inventory/consumption/:consumptionId/void (restores stock to its lots)
   * Manual usage only: usage created by a flock record, vaccination or health
   * event is changed by editing or deleting that record (409 otherwise).
   */
  @Post('consumption/:consumptionId/void')
  @HttpCode(200)
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(FarmMemberRole.MANAGER, FarmMemberRole.OWNER)
  voidConsumption(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('consumptionId', ParseUUIDPipe) consumptionId: string,
    @Req() req: RequestWithUser,
    @Body() dto: VoidStockRecordDto,
  ): Promise<StockConsumption> {
    return this.inventoryService.voidConsumption(
      farmId,
      req.user.id,
      consumptionId,
      dto.reason,
      undefined,
      { requireManual: true },
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // ADJUSTMENTS (write-offs and recounts)
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * POST /farms/:farmId/inventory/adjustments
   * Spoilage/loss/theft/expired/damaged/other: send `quantity` (amount removed).
   * Recount: send `countedQuantity`; the change is derived.
   */
  @Post('adjustments')
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(FarmMemberRole.MANAGER, FarmMemberRole.OWNER)
  recordAdjustment(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Req() req: RequestWithUser,
    @Body() dto: CreateStockAdjustmentDto,
  ): Promise<StockAdjustment> {
    return this.inventoryService.recordAdjustment(farmId, req.user.id, dto);
  }

  /**
   * GET /farms/:farmId/inventory/adjustments?itemId=&reason=&from=&to=&limit=&offset=
   * History of write-offs and recounts, newest first. `from`/`to` are inclusive
   * YYYY-MM-DD dates. Each row lists the batches the change came out of.
   */
  @Get('adjustments')
  @UseGuards(FarmAccessGuard)
  getAdjustments(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Query('itemId') itemId: string | undefined,
    @Query('reason') reason: string | undefined,
    @Query('from') from: string | undefined,
    @Query('to') to: string | undefined,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query('offset', new DefaultValuePipe(0), ParseIntPipe) offset: number,
  ): Promise<StockAdjustmentDto[]> {
    return this.inventoryService.getAdjustments(farmId, {
      itemId,
      reason,
      from,
      to,
      limit,
      offset,
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // LOTS (batches)
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * GET /farms/:farmId/inventory/lots?itemId=&status=available|expired|depleted|all&limit=&offset=
   * Batches with supplier, batch number, expiry status and remaining value.
   * Default `available` is ordered earliest-expiry-first (the order stock is used).
   */
  @Get('lots')
  @UseGuards(FarmAccessGuard)
  getLots(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Query('itemId') itemId: string | undefined,
    @Query('status') status: string | undefined,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query('offset', new DefaultValuePipe(0), ParseIntPipe) offset: number,
  ): Promise<StockLotDto[]> {
    return this.inventoryService.getLots(farmId, { itemId, status, limit, offset });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // CURRENT STOCK
  // ───────────────────────────────────────────────────────────────────────────

  /** GET /farms/:farmId/inventory/current?category= (includes never-purchased items at 0) */
  @Get('current')
  @UseGuards(FarmAccessGuard)
  getFarmInventory(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Query('category') category?: StockCategory,
  ): Promise<CurrentStockDto[]> {
    return this.inventoryService.getFarmInventory(farmId, category);
  }

  /** GET /farms/:farmId/inventory/current/:itemId */
  @Get('current/:itemId')
  @UseGuards(FarmAccessGuard)
  getCurrentStock(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
  ): Promise<CurrentStockDto> {
    return this.inventoryService.getCurrentStock(farmId, itemId);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // ALERTS
  // ───────────────────────────────────────────────────────────────────────────

  /** GET /farms/:farmId/inventory/alerts (active + acknowledged) */
  @Get('alerts')
  @UseGuards(FarmAccessGuard)
  getFarmAlerts(
    @Param('farmId', ParseUUIDPipe) farmId: string,
  ): Promise<StockAlertDto[]> {
    return this.inventoryService.getFarmAlerts(farmId);
  }

  /** PUT /farms/:farmId/inventory/alerts/:alertId/acknowledge */
  @Put('alerts/:alertId/acknowledge')
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(FarmMemberRole.WORKER, FarmMemberRole.MANAGER, FarmMemberRole.OWNER)
  acknowledgeAlert(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('alertId', ParseUUIDPipe) alertId: string,
    @Req() req: RequestWithUser,
  ): Promise<StockAlert> {
    return this.inventoryService.acknowledgeAlert(farmId, req.user.id, alertId);
  }

  /** PUT /farms/:farmId/inventory/alerts/:alertId/resolve */
  @Put('alerts/:alertId/resolve')
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(FarmMemberRole.MANAGER, FarmMemberRole.OWNER)
  resolveAlert(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('alertId', ParseUUIDPipe) alertId: string,
    @Req() req: RequestWithUser,
    @Body() dto: ResolveStockAlertDto,
  ): Promise<StockAlert> {
    return this.inventoryService.resolveAlert(farmId, req.user.id, alertId, dto.notes);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // SUMMARY
  // ───────────────────────────────────────────────────────────────────────────

  /** GET /farms/:farmId/inventory/summary */
  @Get('summary')
  @UseGuards(FarmAccessGuard)
  getInventorySummary(
    @Param('farmId', ParseUUIDPipe) farmId: string,
  ): Promise<StockStatusSummaryDto> {
    return this.inventoryService.getInventorySummary(farmId);
  }
}