import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';

import { SchedulerLockService } from '../scheduler-lock.service';
import { SCHEDULER_CRON } from '../constants/scheduler.constants';
import { SalesService } from '../../sales/sales.service';

/**
 * Re-sends SaleChanged for sales Finance has not caught up with.
 *
 * Replaces the standalone SalesReplayScheduler (setInterval) — this uses the
 * shared scheduler module instead, so:
 *  - only one instance runs the sweep (Postgres advisory lock),
 *  - every run is recorded in JobRunLog,
 *  - "did the replay run, and how many did it re-send?" is a query.
 *
 * Idempotency is still required on the Finance side: the primary SaleChanged
 * event can be delivered twice (e.g. a crash between emit and Finance's
 * commit), so a replay is a safety net, not a guarantee of exactly-once.
 */
@Injectable()
export class SalesScheduler {
  private readonly logger = new Logger(SalesScheduler.name);

  constructor(
    private readonly salesService: SalesService,
    private readonly schedulerLock: SchedulerLockService,
  ) {}

  @Cron(SCHEDULER_CRON.EVERY_HOUR, {
    name: 'sales-replay-unposted',
    timeZone: 'Africa/Nairobi',
  })
  async replayUnpostedSales(): Promise<void> {
    await this.schedulerLock.runExclusive('sales-replay-unposted', async () => {
      const replayed = await this.salesService.replayUnposted();

      if (replayed > 0) {
        this.logger.warn(
          `Re-sent ${replayed} sale(s) that Finance had not posted`,
        );
      }

      return { itemsProcessed: replayed };
    });
  }
}