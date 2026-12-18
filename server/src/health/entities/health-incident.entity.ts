import {
  Column,
  Entity,
  Index,
  OneToMany,
} from 'typeorm';

import { BaseEntity } from '../../common/entities/base.entity';
import {
  DiagnosisSourceType,
  IncidentSeverity,
  IncidentStatus,
  SuspectedCategory,
} from '../enums/health.enums';
import { IncidentEvent } from './incident-event.entity';
import { IncidentFlock } from './incident-flock.entity';
import { IncidentTask } from './incident-task.entity';

@Entity('health_incidents')
@Index('IDX_health_incident_farm_status', ['farmId', 'status'])
@Index(
  'UQ_health_incident_client_request',
  ['farmId', 'clientRequestId'],
  {
    unique: true,
    where: `"clientRequestId" IS NOT NULL`,
  },
)
export class HealthIncident extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @Column({ type: 'varchar', length: 150 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({
    type: 'enum',
    enum: IncidentStatus,
    default: IncidentStatus.SUSPECTED,
  })
  status!: IncidentStatus;

  @Column({ type: 'enum', enum: IncidentSeverity })
  severity!: IncidentSeverity;

  /** The farmer's impression — NOT a diagnosis. */
  @Column({
    type: 'enum',
    enum: SuspectedCategory,
    default: SuspectedCategory.UNKNOWN,
  })
  suspectedCategory!: SuspectedCategory;

  @Column({ type: 'uuid' })
  openedById!: string;

  @Column({ type: 'uuid', nullable: true })
  originAlertId!: string | null;

  /** Client-generated; makes offline retries safe. */
  @Column({ type: 'varchar', length: 64, nullable: true })
  clientRequestId!: string | null;

  // ─── DIAGNOSIS — only ever set with an accountable source ──────────────

  @Column({ type: 'varchar', length: 200, nullable: true })
  confirmedDiagnosis!: string | null;

  @Column({ type: 'enum', enum: DiagnosisSourceType, nullable: true })
  diagnosisSourceType!: DiagnosisSourceType | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  diagnosisSourceName!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  diagnosisRecordedAt!: Date | null;

  @Column({ type: 'uuid', nullable: true })
  diagnosisRecordedById!: string | null;

  // ─── CLOSURE ───────────────────────────────────────────────────────────

  @Column({ type: 'timestamptz', nullable: true })
  closedAt!: Date | null;

  @Column({ type: 'uuid', nullable: true })
  closedById!: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  closeOutcome!: string | null;

  @OneToMany(() => IncidentFlock, (f) => f.incident)
  flocks!: IncidentFlock[];

  @OneToMany(() => IncidentEvent, (e) => e.incident)
  events!: IncidentEvent[];

  @OneToMany(() => IncidentTask, (t) => t.incident)
  tasks!: IncidentTask[];
}