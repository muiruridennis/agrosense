import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { DispatchSettings } from '../entities/dispatch-settings.entity';

@Injectable()
export class DispatchNumberService {
  /**
   * Allocates a farm-specific dispatch number.
   *
   * IMPORTANT:
   * The caller must supply an EntityManager from an active transaction.
   *
   * The settings row is initialized safely under concurrent requests,
   * then locked before incrementing its sequence.
   */
  async generate(manager: EntityManager, farmId: string): Promise<string> {
    // Initialize settings if this is the farm's first dispatch.
    // ON CONFLICT prevents duplicate settings rows during concurrent creation.
    await manager
      .createQueryBuilder()
      .insert()
      .into(DispatchSettings)
      .values({
        farmId,
        prefix: 'DN',
        nextSequence: 1,
        numberPadding: 5,
      })
      .orIgnore()
      .execute();

    // Serialize sequence allocation for this farm.
    const settings = await manager.findOne(DispatchSettings, {
      where: { farmId },
      lock: { mode: 'pessimistic_write' },
    });

    if (!settings) {
      throw new Error(
        `Unable to initialize dispatch settings for farm ${farmId}`,
      );
    }

    const sequence = settings.nextSequence;

    if (!Number.isSafeInteger(sequence) || sequence <= 0) {
      throw new Error('Invalid dispatch number sequence');
    }

    const dispatchNumber = `${settings.prefix}-${String(sequence).padStart(
      settings.numberPadding,
      '0',
    )}`;

    settings.nextSequence = sequence + 1;

    await manager.save(DispatchSettings, settings);

    return dispatchNumber;
  }
}
