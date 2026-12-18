import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';

@Entity('dispatch_settings')
@Check('chk_dispatch_next_sequence', '"nextSequence" > 0')
@Check('chk_dispatch_number_padding', '"numberPadding" BETWEEN 1 AND 10')
@Index('uq_dispatch_settings_farm', ['farmId'], { unique: true })
export class DispatchSettings extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  @Column({ type: 'varchar', length: 10, default: 'DN' })
  prefix!: string;

  @Column({ type: 'int', default: 1 })
  nextSequence!: number;

  @Column({ type: 'int', default: 5 })
  numberPadding!: number;
}
