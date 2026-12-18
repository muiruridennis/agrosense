import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';

/**
 * A person a farm sells to. Exists so credit sales point at a real, findable
 * person instead of a typed name. Never deleted: a buyer who stops trading is
 * archived, because old sales and receipts still reference them.
 *
 * Moved from Finance. The table was renamed (finance_buyers -> sales_buyers),
 * not copied, so existing buyers and their ids are unchanged. Index names are
 * kept as they were.
 *
 * Personal data (Kenya Data Protection Act): collect only what is needed to
 * trace a debtor, and keep idNumber optional.
 */
@Entity('sales_buyers')
@Index('uq_buyer_farm_phone', ['farmId', 'phoneNumber'], { unique: true })
@Index('idx_buyer_farm_name', ['farmId', 'name'])
export class Buyer extends BaseEntity {
  @Column({ type: 'uuid' })
  farmId!: string;

  @ManyToOne(() => Farm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'farmId' })
  farm!: Farm;

  @Column({ type: 'varchar', length: 150 })
  name!: string;

  /** Normalised E.164 (+2547XXXXXXXX). The service normalises before saving. */
  @Column({ type: 'varchar', length: 20 })
  phoneNumber!: string;

  /** A second number or a relative/referee, for tracing a buyer who stops answering. */
  @Column({ type: 'varchar', length: 20, nullable: true })
  alternatePhone!: string | null;

  /** Optional national ID number. */
  @Column({ type: 'varchar', length: 30, nullable: true })
  idNumber!: string | null;

  /** Village, market or stall: where this person can actually be found. */
  @Column({ type: 'varchar', length: 200, nullable: true })
  location!: string | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ type: 'varchar', nullable: true })
  createdBy!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  archivedAt!: Date | null;
}
