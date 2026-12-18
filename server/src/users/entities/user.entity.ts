import { Column, Entity, Index, OneToMany } from 'typeorm';
import { BaseEntity } from '../../common/entities/base.entity';
import { Farm } from '../../farms/entities/farm.entity';
import { FarmMember } from '../../farm-members/entities/farm-member.entity';
import { Notification } from '../../notifications/entities/notification.entity';
import { PasswordResetToken } from '../../password-reset/entities/password-reset-token.entity';

export enum UserRole {
  FARMER = 'farmer',
  AGRONOMIST = 'agronomist',
  ADMIN = 'admin',
}

@Entity('users')
export class User extends BaseEntity {
  @Column({ unique: true, nullable: true, type: 'varchar' })
  email!: string | null;

  @Index()
  @Column({ type: 'varchar', unique: true, nullable: true })
  phoneNumber!: string | null;

  @Column({ type: 'varchar' })
  fullName!: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.FARMER })
  role!: UserRole;

  @Column({ type: 'boolean', default: false })
  isPhoneVerified!: boolean;

  @Column({ type: 'boolean', default: false })
  isEmailVerified!: boolean;

  @OneToMany(() => PasswordResetToken, (resetToken) => resetToken.user)
  passwordResetTokens!: PasswordResetToken[];

  @Column({ type: 'varchar', default: 'en', length: 10 })
  preferredLanguage!: string;

  @Column({ type: 'timestamptz', nullable: true })
  lastLoginAt!: Date | null;

  @Column({ type: 'varchar', nullable: true })
  password!: string | null;

  @Column({ type: 'varchar', nullable: true })
  currentHashedRefreshToken!: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  loginCodeHash!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  loginCodeExpiresAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  deletionRequestedAt: Date | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phoneChangeNewPhone: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  phoneChangeCodeHash: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  phoneChangeCodeExpiresAt: Date | null;

  @Column({ type: 'int', default: 0 })
  phoneChangeAttempts: number;

  @Column({ type: 'timestamptz', nullable: true })
  deletedAt: Date | null;

  @Column({ type: 'int', default: 0 })
  loginCodeAttempts!: number;

  @OneToMany(() => Farm, (farm) => farm.owner)
  farms!: Farm[];

  @OneToMany(() => FarmMember, (member) => member.user)
  farmMembers!: FarmMember[];
  @OneToMany(() => Notification, (notification) => notification.user)
  notifications: Notification[];
}
