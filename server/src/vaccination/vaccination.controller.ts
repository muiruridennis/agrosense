import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { VaccinationService } from './vaccination.service';

import { CreateVaccinationRecordDto } from './dto/create-vaccination-record.dto';
import { UpdateVaccinationRecordDto } from './dto/update-vaccination-record.dto';
import { CreateVaccinationScheduleDto } from './dto/create-vaccination-schedule.dto';
import { UpdateVaccinationScheduleDto } from './dto/update-vaccination-schedule.dto';
import { RescheduleVaccinationScheduleDto } from './dto/reschedule-vaccination-schedule.dto';
import { CancelVaccinationScheduleDto } from './dto/cancel-vaccination-schedule.dto';
import {
  RecordListQueryDto,
  ScheduleListQueryDto,
} from './dto/vaccination-list-query.dto';

import { JwtAuthenticationGuard } from '../auth/guards/jwt-authentication.guard';
import { FarmAccessGuard } from '../auth/guards/farm-access.guard';
import { FarmRoleGuard, RequiredRoles } from '../auth/guards/roles.guard';
import { FarmMemberRole } from '../farm-members/entities/farm-member.entity';
// The caller's PER-FARM role, resolved by FarmAccessGuard — the same
// decorator the flock-records and health controllers use.
import { CurrentFarmActor } from '../auth/decorators/current-farm-actor.decorator';
import type { VaccinationActor } from './vaccination-permissions';

/**
 * Every route is farm-scoped (FarmAccessGuard + flockService.getFlock(flockId,
 * farmId) inside each service call). Who may do what is decided in
 * vaccination-permissions.ts using the actor's role ON THIS FARM:
 *   workers  → record vaccinations, edit their own records
 *   managers/owners → plan, change, reschedule, cancel, write off schedules;
 *                     correct any record; remove records
 */
@Controller('farms/:farmId/flocks/:flockId/vaccinations')
@UseGuards(JwtAuthenticationGuard, FarmAccessGuard)
export class VaccinationController {
  constructor(private readonly vaccinationService: VaccinationService) {}

  // ============================================================
  // RECORDS
  // ============================================================

  @Post('records')
  createRecord(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @CurrentFarmActor() actor: VaccinationActor,
    @Body() dto: CreateVaccinationRecordDto,
  ) {
    return this.vaccinationService.createRecord(flockId, farmId, actor, dto);
  }

  @Get('records')
  findRecords(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Query() query: RecordListQueryDto,
  ) {
    return this.vaccinationService.findRecords(flockId, farmId, query);
  }

  @Get('records/:recordId')
  findRecord(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
  ) {
    return this.vaccinationService.findRecord(flockId, farmId, recordId);
  }

  @Patch('records/:recordId')
  updateRecord(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @CurrentFarmActor() actor: VaccinationActor,
    @Body() dto: UpdateVaccinationRecordDto,
  ) {
    return this.vaccinationService.updateRecord(flockId, farmId, recordId, actor, dto);
  }

  /**
   * Removes a record from the flock's history and coverage. The record is
   * VOIDED, not erased: it stays on file with who removed it and why.
   * `?reason=` is optional so existing clients keep working.
   */
  @Delete('records/:recordId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(FarmRoleGuard)
  @RequiredRoles(FarmMemberRole.OWNER, FarmMemberRole.MANAGER)
  deleteRecord(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @CurrentFarmActor() actor: VaccinationActor,
    @Query('reason') reason?: string,
  ) {
    return this.vaccinationService.deleteRecord(flockId, farmId, recordId, actor, reason);
  }

  // ============================================================
  // SCHEDULES
  // ============================================================

  @Post('schedules')
  createSchedule(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @CurrentFarmActor() actor: VaccinationActor,
    @Body() dto: CreateVaccinationScheduleDto,
  ) {
    return this.vaccinationService.createSchedule(flockId, farmId, actor, dto);
  }

  @Get('schedules')
  findSchedules(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Query() query: ScheduleListQueryDto,
  ) {
    return this.vaccinationService.findSchedules(flockId, farmId, query);
  }

  // Declared BEFORE ':scheduleId' so "upcoming" / "overdue" are never read as ids.
  @Get('schedules/upcoming')
  getUpcomingSchedules(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Query('days', new ParseIntPipe({ optional: true }))
    days = 7,
  ) {
    return this.vaccinationService.getUpcomingSchedules(flockId, farmId, days);
  }

  @Get('schedules/overdue')
  getOverdueSchedules(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
  ) {
    return this.vaccinationService.getOverdueSchedules(flockId, farmId);
  }

  @Get('schedules/:scheduleId')
  findSchedule(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('scheduleId', ParseUUIDPipe) scheduleId: string,
  ) {
    return this.vaccinationService.findSchedule(flockId, farmId, scheduleId);
  }

  @Patch('schedules/:scheduleId')
  updateSchedule(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('scheduleId', ParseUUIDPipe) scheduleId: string,
    @CurrentFarmActor() actor: VaccinationActor,
    @Body() dto: UpdateVaccinationScheduleDto,
  ) {
    return this.vaccinationService.updateSchedule(flockId, farmId, scheduleId, actor, dto);
  }

  /** Gives a missed (or pending) schedule a new date; a missed one returns to pending. */
  @Post('schedules/:scheduleId/reschedule')
  rescheduleSchedule(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('scheduleId', ParseUUIDPipe) scheduleId: string,
    @CurrentFarmActor() actor: VaccinationActor,
    @Body() dto: RescheduleVaccinationScheduleDto,
  ) {
    return this.vaccinationService.rescheduleSchedule(flockId, farmId, scheduleId, actor, dto);
  }

  @Post('schedules/:scheduleId/missed')
  markScheduleMissed(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('scheduleId', ParseUUIDPipe) scheduleId: string,
    @CurrentFarmActor() actor: VaccinationActor,
  ) {
    return this.vaccinationService.markScheduleMissed(flockId, farmId, scheduleId, actor);
  }

  @Post('schedules/:scheduleId/cancel')
  cancelSchedule(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('scheduleId', ParseUUIDPipe) scheduleId: string,
    @CurrentFarmActor() actor: VaccinationActor,
    @Body() dto: CancelVaccinationScheduleDto,
  ) {
    return this.vaccinationService.cancelSchedule(flockId, farmId, scheduleId, actor, dto);
  }
}