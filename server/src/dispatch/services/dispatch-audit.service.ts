
import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { DispatchAuditLog } from '../entities/dispatch-audit-log.entity';
import { DispatchAuditAction } from '../enums/dispatch.enums';

export interface RecordDispatchAuditInput {
  farmId: string;
  dispatchId: string;
  action: DispatchAuditAction;
  actorId: string;
  reason?: string | null;
  changes?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
}

@Injectable()
export class DispatchAuditService {
  /**
   * Records an audit event.
   *
   * Pass the transaction's EntityManager so the audit entry
   * commits or rolls back with the corresponding business operation.
   */
  async record(
    manager: EntityManager,
    input: RecordDispatchAuditInput,
  ): Promise<DispatchAuditLog> {
    const audit = manager.create(DispatchAuditLog, {
      farmId: input.farmId,
      dispatchId: input.dispatchId,
      action: input.action,
      actorId: input.actorId,
      reason: input.reason ?? null,
      changes: input.changes ?? null,
      metadata: input.metadata ?? null,
    });

    return manager.save(DispatchAuditLog, audit);
  }
}
