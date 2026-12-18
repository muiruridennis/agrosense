import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
} from 'typeorm';

import { BaseEntity } from '../../common/entities/base.entity';
import { TaskStatus } from '../enums/health.enums';
import { HealthIncident } from './health-incident.entity';

@Entity('incident_tasks')
export class IncidentTask extends BaseEntity {
  @Column({ type: 'uuid' })
  incidentId!: string;

  @ManyToOne(() => HealthIncident, (i) => i.tasks, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'incidentId' })
  incident!: HealthIncident;

  @Column({ type: 'uuid' })
  farmId!: string;

  @Column({ type: 'varchar', length: 200 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'uuid', nullable: true })
  assignedToId!: string | null;

  @Column({ type: 'date', nullable: true })
  dueDate!: string | null;

  @Column({
    type: 'enum',
    enum: TaskStatus,
    default: TaskStatus.OPEN,
  })
  status!: TaskStatus;

  @Column({ type: 'timestamptz', nullable: true })
  completedAt!: Date | null;

  @Column({ type: 'uuid', nullable: true })
  completedById!: string | null;

  @Column({ type: 'uuid' })
  createdById!: string;
}