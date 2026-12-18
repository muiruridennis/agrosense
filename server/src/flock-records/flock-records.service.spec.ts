import {
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { FlockRecordsService } from './flock-records.service';
import { RecordStatus } from './enums/record-status.enum';
import { FlockStatus } from '../flock/enums';
import { ReviewDecision } from './dto/review-record.dto';
import type { RecordActor } from './record-permissions';
import { jest } from '@jest/globals';

const FARM = 'farm-1';
const FLOCK = 'flock-1';
const REC = 'rec-1';

const owner: RecordActor = { id: 'u-owner', role: 'owner', name: 'Owner' };
const worker: RecordActor = { id: 'u-worker', role: 'worker', name: 'Worker' };

const makeRecord = (over: Record<string, unknown> = {}) => ({
  id: REC,
  flockId: FLOCK,
  createdById: worker.id,
  status: RecordStatus.DRAFT,
  mortalityCount: 3,
  cullingCount: 2,
  flock: { id: FLOCK, house: { farmId: FARM } },
  ...over,
});

function build() {
  const recordRepo = { update: jest.fn(), findOne: jest.fn() };
  const flockRepoQb = {
    setLock: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    getOne: jest.fn(),
  };
  const txRecordRepo = { update: jest.fn() };
  const farmRepo = {
    findOne: jest.fn().mockResolvedValue({ timezone: 'Africa/Nairobi' }),
  };
  const manager = {
    getRepository: jest.fn((entity: { name: string }) =>
      entity.name === 'Flock'
        ? { createQueryBuilder: () => flockRepoQb }
        : txRecordRepo,
    ),
    createQueryBuilder: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      setLock: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn(),
    })),
  };
  const dataSource = {
    transaction: jest.fn((cb: (m: unknown) => unknown) => cb(manager)),
    getRepository: jest.fn((entity: { name: string }) =>
      entity.name === 'Farm' ? farmRepo : { findOne: jest.fn() },
    ),
  };
  const flockService = {
    getFlock: jest.fn(),
    adjustPopulation: jest.fn(),
  };

  const service = new FlockRecordsService(
    recordRepo as never,
    flockService as never,
    dataSource as never,
    { emit: jest.fn() } as never,
  );

  const getRecord = jest.spyOn(service, 'getRecord');

  return {
    service,
    recordRepo,
    txRecordRepo,
    flockRepoQb,
    flockService,
    getRecord,
  };
}

describe('FlockRecordsService — workflow transitions', () => {
  describe('submitRecord', () => {
    it('submits a draft via a status-guarded update', async () => {
      const { service, recordRepo, getRecord } = build();
      getRecord.mockResolvedValue(makeRecord() as never);
      recordRepo.update.mockResolvedValue({ affected: 1 });

      await service.submitRecord(REC, FLOCK, FARM, worker);

      expect(recordRepo.update).toHaveBeenCalledWith(
        { id: REC, status: RecordStatus.DRAFT },
        expect.objectContaining({
          status: RecordStatus.SUBMITTED,
          submittedById: worker.id,
        }),
      );
    });

    it('409s when a concurrent request already moved the record', async () => {
      const { service, recordRepo, getRecord } = build();
      getRecord.mockResolvedValue(makeRecord() as never);
      recordRepo.update.mockResolvedValue({ affected: 0 });

      await expect(
        service.submitRecord(REC, FLOCK, FARM, worker),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('refuses a non-draft record without touching the DB', async () => {
      const { service, recordRepo, getRecord } = build();
      getRecord.mockResolvedValue(
        makeRecord({ status: RecordStatus.APPROVED }) as never,
      );

      await expect(
        service.submitRecord(REC, FLOCK, FARM, owner),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(recordRepo.update).not.toHaveBeenCalled();
    });
  });

  describe('future-date validation', () => {
    it('accepts today in the farm timezone', async () => {
      const { service } = build();
      const now = new Date('2026-11-05T12:00:00Z');

      expect(() =>
        (service as any).assertRecordDateNotFuture(
          '2026-11-05',
          'Africa/Nairobi',
          now,
        ),
      ).not.toThrow();
    });

    it('accepts yesterday in the farm timezone', async () => {
      const { service } = build();
      expect(() =>
        (service as any).assertRecordDateNotFuture(
          '2026-11-04',
          'Africa/Nairobi',
          new Date('2026-11-05T12:00:00Z'),
        ),
      ).not.toThrow();
    });

    it('rejects tomorrow using the farm timezone', async () => {
      const { service } = build();
      expect(() =>
        (service as any).assertRecordDateNotFuture(
          '2026-11-06',
          'Africa/Nairobi',
          new Date('2026-11-05T12:00:00Z'),
        ),
      ).toThrow(BadRequestException);
    });

    it('rejects a date several days in the future', async () => {
      const { service } = build();
      expect(() =>
        (service as any).assertRecordDateNotFuture(
          '2026-11-10',
          'Africa/Nairobi',
          new Date('2026-11-05T12:00:00Z'),
        ),
      ).toThrow(BadRequestException);
    });

    it('evaluates near a timezone boundary using the farm timezone', async () => {
      const { service } = build();
      expect(() =>
        (service as any).assertRecordDateNotFuture(
          '2026-11-05',
          'America/New_York',
          new Date('2026-11-05T23:30:00Z'),
        ),
      ).not.toThrow();

      expect(() =>
        (service as any).assertRecordDateNotFuture(
          '2026-11-06',
          'America/New_York',
          new Date('2026-11-05T23:30:00Z'),
        ),
      ).toThrow(BadRequestException);
    });

    it('rejects updating an existing record to a future date', async () => {
      const { service, getRecord, flockService } = build();
      getRecord.mockResolvedValue(
        makeRecord({ status: RecordStatus.DRAFT }) as never,
      );
      flockService.getFlock.mockResolvedValue({
        id: FLOCK,
        status: FlockStatus.ACTIVE,
        currentCount: 100,
        type: 'layer',
      });

      await expect(
        service.updateRecord(REC, FLOCK, FARM, worker, {
          recordDate: '2026-11-06',
        } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('allows historical imports by keeping valid historical dates through', async () => {
      const { service } = build();
      expect(() =>
        (service as any).assertRecordDateNotFuture(
          '2026-11-03',
          'Africa/Nairobi',
          new Date('2026-11-05T12:00:00Z'),
        ),
      ).not.toThrow();
    });

    it('rejects malformed recordDate strings before the service saves', async () => {
      const { service } = build();
      expect(() =>
        (service as any).assertRecordDateNotFuture(
          'not-a-date',
          'Africa/Nairobi',
          new Date('2026-11-05T12:00:00Z'),
        ),
      ).toThrow(BadRequestException);
    });
  });

  describe('reviewRecord', () => {
    const submitted = () =>
      makeRecord({ status: RecordStatus.SUBMITTED }) as never;

    it('requires a note when flagging', async () => {
      const { service, getRecord } = build();
      getRecord.mockResolvedValue(submitted());

      await expect(
        service.reviewRecord(REC, FLOCK, FARM, owner, {
          decision: ReviewDecision.FLAG,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('blocks workers from reviewing', async () => {
      const { service, getRecord } = build();
      getRecord.mockResolvedValue(submitted());

      await expect(
        service.reviewRecord(REC, FLOCK, FARM, worker, {
          decision: ReviewDecision.APPROVE,
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('approve: applies population exactly once, under a flock lock', async () => {
      const { service, txRecordRepo, flockRepoQb, flockService, getRecord } =
        build();
      getRecord.mockResolvedValue(submitted());
      flockRepoQb.getOne.mockResolvedValue({ id: FLOCK, currentCount: 100 });
      txRecordRepo.update.mockResolvedValue({ affected: 1 });

      await service.reviewRecord(REC, FLOCK, FARM, owner, {
        decision: ReviewDecision.APPROVE,
      });

      expect(flockRepoQb.setLock).toHaveBeenCalledWith('pessimistic_write');
      expect(flockService.adjustPopulation).toHaveBeenCalledTimes(1);
      expect(flockService.adjustPopulation).toHaveBeenCalledWith(
        FLOCK,
        -5,
        expect.anything(),
      );
    });

    it('approve: a lost race (affected 0) does NOT touch the population', async () => {
      const { service, txRecordRepo, flockRepoQb, flockService, getRecord } =
        build();
      getRecord.mockResolvedValue(submitted());
      flockRepoQb.getOne.mockResolvedValue({ id: FLOCK, currentCount: 100 });
      txRecordRepo.update.mockResolvedValue({ affected: 0 });

      await expect(
        service.reviewRecord(REC, FLOCK, FARM, owner, {
          decision: ReviewDecision.APPROVE,
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(flockService.adjustPopulation).not.toHaveBeenCalled();
    });

    it('approve: rejects when the locked population is too small', async () => {
      const { service, txRecordRepo, flockRepoQb, flockService, getRecord } =
        build();
      getRecord.mockResolvedValue(submitted());
      flockRepoQb.getOne.mockResolvedValue({ id: FLOCK, currentCount: 4 });

      await expect(
        service.reviewRecord(REC, FLOCK, FARM, owner, {
          decision: ReviewDecision.APPROVE,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(txRecordRepo.update).not.toHaveBeenCalled();
      expect(flockService.adjustPopulation).not.toHaveBeenCalled();
    });
  });
});
