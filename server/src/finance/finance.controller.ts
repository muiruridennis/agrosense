import {
  applyDecorators,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthenticationGuard } from '../auth/guards/jwt-authentication.guard';
import { FarmRoleGuard, RequiredRoles } from '../auth/guards/roles.guard';
import type { RequestWithUser } from '../auth/interfaces/request-with-user.interface';
import { FarmMemberRole } from '../farm-members/entities/farm-member.entity';
import {
  ConfirmAcknowledgementDto,
  ManualAcknowledgementDto,
} from './dtos/acknowledgement.dto';
import { CreateBuyerDto, UpdateBuyerDto } from './dtos/buyer.dto';
import {
  CreateCostEntryDto,
  CreateRevenueEntryDto,
  RecordPaymentDto,
  UpdateCostEntryDto,
  UpdateFinanceSettingsDto,
  UpdateRevenueEntryDto,
  UpsertBudgetDto,
  VoidDto,
} from './dtos/finance.dto';
import { CostCategory } from './enums/cost-category.enum';
import { RevenueCategory } from './enums/revenue-category.enum';
import {
  CostEntryType,
  EntrySource,
  FinanceUnit,
  PaymentDirection,
  PaymentMethod,
  PaymentStatus,
} from './enums/finance.enums';
import { FinanceInsightsService } from './finance-insights.service';
import { FinanceReportsService } from './finance-reports.service';
import {
  FinanceService,
  parseEntryFilters,
  parsePaymentFilters,
} from './finance.service';
import { parseIntParam } from './utils/finance.utils';

/** Money is sensitive: workers have no finance access at all. */
const ManagerOrOwner = () =>
  applyDecorators(
    UseGuards(FarmRoleGuard),
    RequiredRoles(FarmMemberRole.MANAGER, FarmMemberRole.OWNER),
  );
const OwnerOnly = () =>
  applyDecorators(
    UseGuards(FarmRoleGuard),
    RequiredRoles(FarmMemberRole.OWNER),
  );

type Q = Record<string, string | undefined>;

@Controller('farms/:farmId/finance')
@UseGuards(JwtAuthenticationGuard)
export class FinanceController {
  constructor(
    private readonly finance: FinanceService,
    private readonly reports: FinanceReportsService,
    private readonly insights: FinanceInsightsService,
   
  ) {}

  // ───────────────────────────── Costs ─────────────────────────────

  /** Record an expense. Include `payment` if it was paid at the time. */
  @Post('costs')
  @ManagerOrOwner()
  createCost(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Req() req: RequestWithUser,
    @Body() dto: CreateCostEntryDto,
  ) {
    return this.finance.createEntry('cost', farmId, req.user.id, dto);
  }

  /** ?from&to&category&flockId&counterparty&paymentStatus&entryType&source&includeVoided&limit&offset */
  @Get('costs')
  @ManagerOrOwner()
  listCosts(@Param('farmId', ParseUUIDPipe) farmId: string, @Query() q: Q) {
    return this.finance.listEntries(
      'cost',
      farmId,
      parseEntryFilters('cost', q),
    );
  }

  @Get('costs/:id')
  @ManagerOrOwner()
  getCost(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.finance.getEntry('cost', farmId, id);
  }

  /** Manual entries only. Totals are recomputed server-side. */
  @Patch('costs/:id')
  @ManagerOrOwner()
  updateCost(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestWithUser,
    @Body() dto: UpdateCostEntryDto,
  ) {
    return this.finance.updateEntry('cost', farmId, req.user.id, id, dto);
  }

  @Post('costs/:id/void')
  @HttpCode(200)
  @ManagerOrOwner()
  voidCost(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestWithUser,
    @Body() dto: VoidDto,
  ) {
    return this.finance.voidEntry('cost', farmId, req.user.id, id, dto.reason);
  }

  // ───────────────────────────── Revenue ─────────────────────────────

  /** Record a sale (eggs in trays, birds, manure...). Include `payment` if paid at the time. */
  @Post('revenue')
  @ManagerOrOwner()
  createRevenue(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Req() req: RequestWithUser,
    @Body() dto: CreateRevenueEntryDto,
  ) {
    return this.finance.createEntry('revenue', farmId, req.user.id, dto);
  }

  /** Same filters as costs, plus ?buyerId for one buyer's sales. */
  @Get('revenue')
  @ManagerOrOwner()
  listRevenue(@Param('farmId', ParseUUIDPipe) farmId: string, @Query() q: Q) {
    return this.finance.listEntries(
      'revenue',
      farmId,
      parseEntryFilters('revenue', q),
    );
  }

  @Get('revenue/:id')
  @ManagerOrOwner()
  getRevenue(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.finance.getEntry('revenue', farmId, id);
  }

  @Patch('revenue/:id')
  @ManagerOrOwner()
  updateRevenue(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestWithUser,
    @Body() dto: UpdateRevenueEntryDto,
  ) {
    return this.finance.updateEntry('revenue', farmId, req.user.id, id, dto);
  }

  @Post('revenue/:id/void')
  @HttpCode(200)
  @ManagerOrOwner()
  voidRevenue(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestWithUser,
    @Body() dto: VoidDto,
  ) {
    return this.finance.voidEntry(
      'revenue',
      farmId,
      req.user.id,
      id,
      dto.reason,
    );
  }

 
  // ───────────────────────────── Payments ─────────────────────────────

  /** Pay (or part-pay) a cost entry, or receive (part) payment for a sale. */
  @Post('payments')
  @ManagerOrOwner()
  recordPayment(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Req() req: RequestWithUser,
    @Body() dto: RecordPaymentDto,
  ) {
    return this.finance.recordPayment(farmId, req.user.id, dto);
  }

  /** ?from&to&method&direction&entryId&includeVoided&limit&offset */
  @Get('payments')
  @ManagerOrOwner()
  listPayments(@Param('farmId', ParseUUIDPipe) farmId: string, @Query() q: Q) {
    return this.finance.listPayments(farmId, parsePaymentFilters(q));
  }

  @Post('payments/:id/void')
  @HttpCode(200)
  @ManagerOrOwner()
  voidPayment(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestWithUser,
    @Body() dto: VoidDto,
  ) {
    return this.finance.voidPayment(farmId, req.user.id, id, dto.reason);
  }

  // ───────────────────────────── Reports ─────────────────────────────

  /** ?from&to (default: this month to date) &compare=false to skip the previous-period comparison */
  @Get('reports/summary')
  @ManagerOrOwner()
  summary(@Param('farmId', ParseUUIDPipe) farmId: string, @Query() q: Q) {
    return this.reports.getSummary(farmId, q.from, q.to, q.compare !== 'false');
  }

  @Get('reports/cash-flow')
  @ManagerOrOwner()
  cashFlow(@Param('farmId', ParseUUIDPipe) farmId: string, @Query() q: Q) {
    return this.reports.getCashFlow(farmId, q.from, q.to);
  }

  @Get('reports/flocks')
  @ManagerOrOwner()
  flockLeaderboard(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Query() q: Q,
  ) {
    return this.reports.getFlockLeaderboard(farmId, q.from, q.to);
  }

  /** No dates = lifetime with production figures; with dates = that range from Finance data only. */
  @Get('reports/flocks/:flockId')
  @ManagerOrOwner()
  flockReport(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Query() q: Q,
  ) {
    return this.reports.getFlockReport(farmId, flockId, q.from, q.to);
  }

  @Get('reports/receivables')
  @ManagerOrOwner()
  receivables(@Param('farmId', ParseUUIDPipe) farmId: string, @Query() q: Q) {
    return this.reports.getReceivables(
      farmId,
      parseIntParam(q.limit, 'limit', 200, 1, 2000),
    );
  }

  @Get('reports/payables')
  @ManagerOrOwner()
  payables(@Param('farmId', ParseUUIDPipe) farmId: string, @Query() q: Q) {
    return this.reports.getPayables(
      farmId,
      parseIntParam(q.limit, 'limit', 200, 1, 2000),
    );
  }

  /** ?from&to&granularity=day|week|month (default month) */
  @Get('reports/trend')
  @ManagerOrOwner()
  trend(@Param('farmId', ParseUUIDPipe) farmId: string, @Query() q: Q) {
    const granularity =
      q.granularity === 'day' ||
      q.granularity === 'week' ||
      q.granularity === 'month'
        ? q.granularity
        : 'month';
    return this.reports.getTrend(farmId, q.from, q.to, granularity);
  }

  /** Rule-based findings with evidence, computed from the ledger on request. */
  @Get('insights')
  @ManagerOrOwner()
  getInsights(@Param('farmId', ParseUUIDPipe) farmId: string) {
    return this.insights.getInsights(farmId);
  }

  // ───────────────────────────── Cash ─────────────────────────────

  @Get('cash/position')
  @ManagerOrOwner()
  cashPosition(@Param('farmId', ParseUUIDPipe) farmId: string) {
    return this.reports.getCashPosition(farmId);
  }

  /** ?days=30 (1-180) */
  @Get('cash/outlook')
  @ManagerOrOwner()
  cashOutlook(@Param('farmId', ParseUUIDPipe) farmId: string, @Query() q: Q) {
    return this.reports.getCashOutlook(
      farmId,
      parseIntParam(q.days, 'days', 30, 1, 180),
    );
  }

  @Get('settings')
  @ManagerOrOwner()
  getSettings(@Param('farmId', ParseUUIDPipe) farmId: string) {
    return this.finance.getSettings(farmId);
  }

  @Put('settings')
  @OwnerOnly()
  updateSettings(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Req() req: RequestWithUser,
    @Body() dto: UpdateFinanceSettingsDto,
  ) {
    return this.finance.updateSettings(farmId, req.user.id, dto);
  }

  // ───────────────────────────── Budgets ─────────────────────────────

  @Get('budgets/:period')
  @ManagerOrOwner()
  getBudget(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('period') period: string,
  ) {
    return this.reports.getBudgetVsActual(farmId, period);
  }

  @Put('budgets/:period/:category')
  @OwnerOnly()
  upsertBudget(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('period') period: string,
    @Param('category', new ParseEnumPipe(CostCategory)) category: CostCategory,
    @Req() req: RequestWithUser,
    @Body() dto: UpsertBudgetDto,
  ) {
    return this.finance.upsertBudget(
      farmId,
      req.user.id,
      period,
      category,
      dto,
    );
  }

  @Delete('budgets/:period/:category')
  @OwnerOnly()
  deleteBudget(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('period') period: string,
    @Param('category', new ParseEnumPipe(CostCategory)) category: CostCategory,
    @Req() req: RequestWithUser,
  ) {
    return this.finance.deleteBudget(farmId, req.user.id, period, category);
  }

  // ───────────────────────────── Audit and metadata ─────────────────────────────

  /** ?entityType&entityId&limit&offset */
  @Get('audit')
  @OwnerOnly()
  audit(@Param('farmId', ParseUUIDPipe) farmId: string, @Query() q: Q) {
    return this.finance.getAudit(farmId, q);
  }

  /** Categories, units and enums for building forms. */
  @Get('meta')
  @ManagerOrOwner()
  meta() {
    return {
      costCategories: Object.values(CostCategory),
      revenueCategories: Object.values(RevenueCategory),
      units: Object.values(FinanceUnit),
      paymentMethods: Object.values(PaymentMethod),
      paymentDirections: Object.values(PaymentDirection),
      paymentStatuses: Object.values(PaymentStatus),
      costEntryTypes: Object.values(CostEntryType),
      entrySources: Object.values(EntrySource),
      eggsPerTray: 30,
      currency: 'KES',
    };
  }
}
