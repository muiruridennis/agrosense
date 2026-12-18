import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';

import { SchedulerLockService } from '../scheduler-lock.service';
import { SCHEDULER_CRON } from '../constants/scheduler.constants';
import { UsersService } from '../../users/users.service';

const GRACE_PERIOD_DAYS = 30;
const BATCH_SIZE = 500;

@Injectable()
export class AccountDeletionScheduler {
  private readonly logger = new Logger(AccountDeletionScheduler.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly schedulerLock: SchedulerLockService,
  ) {}

  @Cron(SCHEDULER_CRON.DAILY_MIDNIGHT, {
    name: 'account-deletion-sweep',
    timeZone: 'Africa/Nairobi',
  })
  async processPendingDeletions(): Promise<void> {
    await this.schedulerLock.runExclusive(
      'account-deletion-sweep',
      async () => {
        const cutoff = new Date(
          Date.now() - GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000,
        );

        const pending = await this.usersService.findUsersPendingDeletion(
          cutoff,
          BATCH_SIZE,
        );

        if (pending.length === 0) {
          this.logger.log('No accounts pending deletion.');
          return { itemsProcessed: 0 };
        }

        let processed = 0;
        let failed = 0;

        for (const user of pending) {
          try {
            const anonymized = await this.usersService.anonymizeExpiredAccount(
              user.id,
              cutoff,
            );

            if (anonymized) {
              processed++;
            }
          } catch (error) {
            failed++;

            this.logger.error(
              `Failed to anonymize user ${user.id}: ${
                error instanceof Error ? error.message : String(error)
              }`,
            );
          }
        }

        this.logger.log(
          `Account deletion sweep completed. Processed: ${processed}, Failed: ${failed}.`,
        );

        return {
          itemsProcessed: processed,
          failed,
        };
      },
    );
  }
}
