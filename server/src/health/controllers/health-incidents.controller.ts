import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthenticationGuard } from '../../auth/guards/jwt-authentication.guard';
import { FarmAccessGuard } from '../../auth/guards/farm-access.guard';
import { CurrentFarmActor } from '../../auth/decorators/current-farm-actor.decorator';
import type { HealthActor } from '../health-permissions';
import { HealthIncidentsService } from '../services/health-incidents.service';
import {
  AddIncidentFlocksDto,
  AddIncidentNoteDto,
  CloseIncidentDto,
  CreateIncidentDto,
  CreateIncidentTaskDto,
  IncidentListQueryDto,
  RecordDiagnosisDto,
  ReopenIncidentDto,
  TransitionIncidentDto,
  UpdateIncidentTaskDto,
} from '../dtos/health-incident.dto';

@Controller('farms/:farmId/health/incidents')
@UseGuards(JwtAuthenticationGuard, FarmAccessGuard)
export class HealthIncidentsController {
  constructor(private readonly incidents: HealthIncidentsService) {}

  @Post()
  create(
    @Param('farmId') farmId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Body() dto: CreateIncidentDto,
  ) {
    return this.incidents.create(farmId, actor, dto);
  }

  @Get()
  list(@Param('farmId') farmId: string, @Query() query: IncidentListQueryDto) {
    return this.incidents.list(farmId, query);
  }

  @Get(':incidentId')
  get(
    @Param('farmId') farmId: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
  ) {
    return this.incidents.get(farmId, incidentId);
  }

  /** Shareable record for a vet. A future share-link feature renders this. */
  @Get(':incidentId/summary')
  summary(
    @Param('farmId') farmId: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
  ) {
    return this.incidents.getSummary(farmId, incidentId);
  }

  @Patch(':incidentId/status')
  transition(
    @Param('farmId') farmId: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Body() dto: TransitionIncidentDto,
  ) {
    return this.incidents.transition(farmId, actor, incidentId, dto);
  }

  @Post(':incidentId/diagnosis')
  diagnosis(
    @Param('farmId') farmId: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Body() dto: RecordDiagnosisDto,
  ) {
    return this.incidents.recordDiagnosis(farmId, actor, incidentId, dto);
  }

  @Post(':incidentId/close')
  close(
    @Param('farmId') farmId: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Body() dto: CloseIncidentDto,
  ) {
    return this.incidents.close(farmId, actor, incidentId, dto);
  }

  @Post(':incidentId/reopen')
  reopen(
    @Param('farmId') farmId: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Body() dto: ReopenIncidentDto,
  ) {
    return this.incidents.reopen(farmId, actor, incidentId, dto);
  }

  @Post(':incidentId/notes')
  addNote(
    @Param('farmId') farmId: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Body() dto: AddIncidentNoteDto,
  ) {
    return this.incidents.addNote(farmId, actor, incidentId, dto);
  }

  @Post(':incidentId/flocks')
  addFlocks(
    @Param('farmId') farmId: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Body() dto: AddIncidentFlocksDto,
  ) {
    return this.incidents.addFlocks(farmId, actor, incidentId, dto);
  }

  @Post(':incidentId/tasks')
  createTask(
    @Param('farmId') farmId: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Body() dto: CreateIncidentTaskDto,
  ) {
    return this.incidents.createTask(farmId, actor, incidentId, dto);
  }

  @Patch(':incidentId/tasks/:taskId')
  updateTask(
    @Param('farmId') farmId: string,
    @Param('incidentId', ParseUUIDPipe) incidentId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @CurrentFarmActor() actor: HealthActor,
    @Body() dto: UpdateIncidentTaskDto,
  ) {
    return this.incidents.updateTask(farmId, actor, incidentId, taskId, dto);
  }
}