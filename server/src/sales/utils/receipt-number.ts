import { ConflictException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { Sale, SalesSettings } from '../entities';

export const formatReceiptNumber = (n: number): string =>
  `R-${String(n).padStart(5, '0')}`;

/**
 * Hands out the farm's next receipt number. Call inside the transaction that
 * creates the sale: the settings row is locked while the counter moves, so two
 * concurrent sales can never receive the same number.
 *
 * A number typed in by hand from a paper receipt book may equal a future
 * automatic one (e.g. someone typed R-00005). Taken numbers are skipped, so
 * the unique index never turns an automatic number into a failed sale.
 */
export async function allocateReceiptNumber(
  tx: EntityManager,
  farmId: string,
): Promise<string> {
  let settings = await tx.findOne(SalesSettings, {
    where: { farmId },
    lock: { mode: 'pessimistic_write' },
  });
  if (!settings) {
    // First use for this farm. ON CONFLICT DO NOTHING covers two requests
    // racing to create the row; the locking read below then serialises them.
    await tx
      .createQueryBuilder()
      .insert()
      .into(SalesSettings)
      .values({ farmId })
      .orIgnore()
      .execute();
    settings = await tx.findOneOrFail(SalesSettings, {
      where: { farmId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  for (let attempt = 0; attempt < 50; attempt++) {
    settings.receiptSequence += 1;
    const number = formatReceiptNumber(settings.receiptSequence);
    const taken = await tx.count(Sale, { where: { farmId, receiptNumber: number } });
    if (taken === 0) {
      await tx.save(settings);
      return number;
    }
  }
  throw new ConflictException('Could not allocate a receipt number. Try again.');
}
