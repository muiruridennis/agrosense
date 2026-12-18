import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { FlockRecordsService } from './flock-records.service';
import { CreateFlockRecordDto } from './dto/create-flock-record.dto';
import { UpdateFlockRecordDto } from './dto/update-flock-record.dto';
import { ReviewRecordDto } from './dto/review-record.dto';
import { FlockRecordsFilterDto } from './dto/flock-records-query.dto';
import { RecordCoverageQueryDto } from './dto/record-coverage-query.dto';
import { RecordCoverageResponseDto } from './dto/record-coverage-response.dto';

import { JwtAuthenticationGuard } from '../auth/guards/jwt-authentication.guard';
import { FarmAccessGuard } from '../auth/guards/farm-access.guard';
import { toFlockRecordResponse } from './flock-records.mapper';

// Assumes a param decorator that reads the caller's PER-FARM role off the
// request — this must come from whatever FarmAccessGuard resolves for
// :farmId, not a role sitting statically on the JWT, since one user can be
// owner on one farm and worker on another. Swap this import for whatever
// your app actually exposes; the shape it needs to return is
// `{ id: string; role: 'owner' | 'manager' | 'worker' }`.
import { CurrentFarmActor } from '../auth/decorators/current-farm-actor.decorator';
import type { RecordActor } from './record-permissions';

@Controller('farms/:farmId/flocks/:flockId/records')
@UseGuards(JwtAuthenticationGuard, FarmAccessGuard)
export class FlockRecordsController {
  constructor(private readonly flockRecordsService: FlockRecordsService) {}

  // ═══════════════════════════════════════════════════════════════════════
  // CREATE — lands as draft; send `submit: true` in the body to create and
  // submit for review in one step ("Submit for review" button). Omit it for
  // "Save draft".
  // ═══════════════════════════════════════════════════════════════════════

  @Post()
  async create(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @CurrentFarmActor() actor: RecordActor,
    @Body() dto: CreateFlockRecordDto,
  ) {
    const record = await this.flockRecordsService.createRecord(
      flockId,
      farmId,
      actor,
      dto,
    );
    return toFlockRecordResponse(record, actor);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // SUBMIT — draft → submitted
  // ═══════════════════════════════════════════════════════════════════════

  @Patch(':recordId/submit')
  async submit(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @CurrentFarmActor() actor: RecordActor,
  ) {
    const record = await this.flockRecordsService.submitRecord(
      recordId,
      flockId,
      farmId,
      actor,
    );
    return toFlockRecordResponse(record, actor);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // REVIEW — submitted → approved | flagged
  // ═══════════════════════════════════════════════════════════════════════

  @Patch(':recordId/review')
  async review(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @CurrentFarmActor() actor: RecordActor,
    @Body() dto: ReviewRecordDto,
  ) {
    const record = await this.flockRecordsService.reviewRecord(
      recordId,
      flockId,
      farmId,
      actor,
      dto,
    );
    return toFlockRecordResponse(record, actor);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // PENDING REVIEW — drives the manager's review queue
  // ═══════════════════════════════════════════════════════════════════════

  @Get('pending-review')
  async findPendingReview(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @CurrentFarmActor() actor: RecordActor,
  ) {
    const records = await this.flockRecordsService.getPendingReview(
      flockId,
      farmId,
    );
    return records.map((r) => toFlockRecordResponse(r, actor));
  }

  // ═══════════════════════════════════════════════════════════════════════
  // COVERAGE — missing / draft / flagged days for this flock over a range.
  // MUST stay above `:recordId`, or "coverage" is matched as a record id
  // (and rejected by ParseUUIDPipe with a 400).
  // ═══════════════════════════════════════════════════════════════════════

  @Get('coverage')
  async coverage(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Query() query: RecordCoverageQueryDto,
  ): Promise<RecordCoverageResponseDto> {
    return this.flockRecordsService.getRecordCoverage(
      flockId,
      farmId,
      query.from,
      query.to,
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // READ MANY
  // ═══════════════════════════════════════════════════════════════════════

  @Get()
  async findAll(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @CurrentFarmActor() actor: RecordActor,
    @Query() filters: FlockRecordsFilterDto,
  ) {
    const records = await this.flockRecordsService.getRecords(
      flockId,
      farmId,
      filters,
    );
    return records.map((r) => toFlockRecordResponse(r, actor));
  }

  // ═══════════════════════════════════════════════════════════════════════
  // READ ONE
  // ═══════════════════════════════════════════════════════════════════════

  @Get(':recordId')
  async findOne(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @CurrentFarmActor() actor: RecordActor,
  ) {
    const record = await this.flockRecordsService.getRecord(
      recordId,
      flockId,
      farmId,
    );
    return toFlockRecordResponse(record, actor);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // UPDATE — editing a non-approved record resets it to draft; send
  // `submit: true` to save and resubmit in one step ("Save & resubmit").
  // ═══════════════════════════════════════════════════════════════════════

  @Patch(':recordId')
  async update(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @CurrentFarmActor() actor: RecordActor,
    @Body() dto: UpdateFlockRecordDto,
  ) {
    const record = await this.flockRecordsService.updateRecord(
      recordId,
      flockId,
      farmId,
      actor,
      dto,
    );
    return toFlockRecordResponse(record, actor);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // DELETE
  // ═══════════════════════════════════════════════════════════════════════

  @Delete(':recordId')
  async remove(
    @Param('farmId') farmId: string,
    @Param('flockId', ParseUUIDPipe) flockId: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @CurrentFarmActor() actor: RecordActor,
  ): Promise<{ message: string }> {
    return await this.flockRecordsService.deleteRecord(
      recordId,
      flockId,
      farmId,
      actor,
    );
  }
}
