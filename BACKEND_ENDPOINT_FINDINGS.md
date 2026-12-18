# Backend Endpoint Findings

## 1. Requested Functionality

Investigated the backend application health/readiness endpoint. This is the route used to verify that the NestJS API is running and that the database is reachable.

## 2. Recommended Endpoint

| Property       | Value              |
| -------------- | ------------------ |
| HTTP Method    | GET                |
| Full Endpoint  | GET /api/v1/health |
| Authentication | None               |
| Authorization  | None               |

## 3. Controller

```text
File: server/src/health/health.controller.ts
Controller: HealthController
Method: check()
Prefix: @Controller('health')
Route: @Get()
```

Source:

```ts
@Controller("health")
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private db: TypeOrmHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([async () => this.db.pingCheck("database")]);
  }
}
```

## 4. Parameters

### Path Parameters

None.

### Query Parameters

None.

### Request Body

None.

### Headers

None required by this endpoint.

## 5. Expected Response

The controller returns the result of `HealthCheckService.check()`, which is the standard Terminus health-check payload. Because the project applies a global `TransformInterceptor`, the actual HTTP response is wrapped as:

```json
{
  "success": true,
  "data": {
    "status": "up",
    "info": {
      "database": {
        "status": "up"
      }
    },
    "error": {},
    "details": {
      "database": {
        "status": "up"
      }
    }
  },
  "timestamp": "2026-09-03T00:00:00.000Z"
}
```

The underlying controller result is not a custom DTO; it is the standard health-check object returned by NestJS Terminus and then transformed by `TransformInterceptor`.

## 6. NestJS Request Flow

```text
Request
→ Global Prefix: app.setGlobalPrefix('api/v1')
→ Controller: HealthController
→ Route: @Controller('health') + @Get()
→ Method: check()
→ Service: HealthCheckService.check()
→ Database/Repository: TypeOrmHealthIndicator.pingCheck('database')
→ TypeORM database health check
→ Response
→ TransformInterceptor wraps response as { success, data, timestamp }
```

## 7. Relevant Source Files

- `server/src/main.ts` — global prefix and global middleware/interceptors; key lines include `app.setGlobalPrefix('api/v1')` and global `TransformInterceptor` registration.
- `server/src/app.module.ts` — imports `HealthModule` and registers the application modules.
- `server/src/health/health.module.ts` — registers `HealthController` with `TerminusModule`.
- `server/src/health/health.controller.ts` — actual endpoint definition.
- `server/src/common/interceptors/transform.interceptor.ts` — wraps responses with `{ success, data, timestamp }`.

Key line references:

- `server/src/main.ts:34` — `app.setGlobalPrefix('api/v1');`
- `server/src/health/health.controller.ts:4` — `@Controller('health')`
- `server/src/health/health.controller.ts:11-16` — `@Get()` + `HealthCheckService.check()`
- `server/src/common/interceptors/transform.interceptor.ts:17-31` — response wrapper logic

## 8. Related Endpoints

Closest related endpoint:

- `GET /api/v1/` from `AppController.getHello()`
  - File: `server/src/app.controller.ts`
  - This is a root application endpoint, not a server/database health check.
  - It simply returns the app service response and is not the same as a health/readiness endpoint.

Other route patterns in the backend use JWT/auth guards, but the health route itself has no auth requirement. The correct endpoint for monitoring service/database status is `GET /api/v1/health`.

## 9. Missing Functionality

No missing health endpoint is present. The required functionality exists and is implemented.

## 10. Confidence

HIGH

Reasoning: the route is directly defined in the actual controller, the global prefix is explicitly configured in `server/src/main.ts`, and the health-check logic uses NestJS Terminus with a database ping check. There is no ambiguity in the composition of the final endpoint.

## Notes on Swagger/OpenAPI

There is no Swagger/OpenAPI configuration in the backend source tree (`@nestjs/swagger`, `SwaggerModule`, or `DocumentBuilder` were not found). The route was verified directly from the NestJS decorators and bootstrap configuration.

Users
GET /api/v1/users
GET /api/v1/users/me
GET /api/v1/users/:id
PATCH /api/v1/users/me
DELETE /api/v1/users/:id
Farms
POST /api/v1/farms
GET /api/v1/farms
GET /api/v1/farms/:id
PATCH /api/v1/farms/:id
DELETE /api/v1/farms/:id
Farm Members
POST /api/v1/farms/:farmId/members
POST /api/v1/farms/:farmId/members/invitations
GET /api/v1/farms/:farmId/members/invitations
GET /api/v1/farms/:farmId/members/invitations/:invitationId
POST /api/v1/farms/:farmId/members/invitations/:invitationId/resend
POST /api/v1/farms/:farmId/members/invitations/:invitationId/revoke
GET /api/v1/farms/:farmId/members
GET /api/v1/farms/:farmId/members/summary
GET /api/v1/farms/:farmId/members/:memberId
PATCH /api/v1/farms/:farmId/members/:memberId
DELETE /api/v1/farms/:farmId/members/:memberId
POST /api/v1/farms/:farmId/members/transfer-ownership
Farm Invitations
POST /api/v1/farm-invitations/accept
Current User Farms
GET /api/v1
GET /api/v1/users/me/manager-farms
Authentication
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/logout
GET /api/v1/auth/currentuser
GET /api/v1/auth/refresh
Email Verification
POST /api/v1/email-verification/confirm
POST /api/v1/email-verification/resend-confirmation-link
Email
GET /api/v1/email/logs
GET /api/v1/email/stats
POST /api/v1/email/test
Feature Flags
POST /api/v1/feature-flags
GET /api/v1/feature-flags
GET /api/v1/feature-flags/:id
PATCH /api/v1/feature-flags/:id
DELETE /api/v1/feature-flags/:id
SMS
GET /api/v1/sms/health
GET /api/v1/sms/balance
GET /api/v1/sms/account
POST /api/v1/sms/send
POST /api/v1/sms/bulk
POST /api/v1/sms/test
Push Notifications
POST /api/v1/push/tokens
DELETE /api/v1/push/tokens/:token
Inventory
POST /api/v1/farms/:farmId/inventory/items
GET /api/v1/farms/:farmId/inventory/items
PUT /api/v1/farms/:farmId/inventory/items/:itemId
POST /api/v1/farms/:farmId/inventory/purchases
GET /api/v1/farms/:farmId/inventory/purchases/:itemId
POST /api/v1/farms/:farmId/inventory/consumption
POST /api/v1/farms/:farmId/inventory/adjustments
GET /api/v1/farms/:farmId/inventory/current
GET /api/v1/farms/:farmId/inventory/current/:itemId
GET /api/v1/farms/:farmId/inventory/alerts
PUT /api/v1/farms/:farmId/inventory/alerts/:alertId/acknowledge
PUT /api/v1/farms/:farmId/inventory/alerts/:alertId/resolve
GET /api/v1/farms/:farmId/inventory/summary
Finance
POST /api/v1/finance/farms/:farmId/costs
GET /api/v1/finance/farms/:farmId/costs
PATCH /api/v1/finance/farms/:farmId/costs/:costId/pay

POST /api/v1/finance/farms/:farmId/revenue
GET /api/v1/finance/farms/:farmId/revenue
PATCH /api/v1/finance/farms/:farmId/revenue/:revenueId/pay

GET /api/v1/finance/farms/:farmId/summary/:period
GET /api/v1/finance/farms/:farmId/compare
GET /api/v1/finance/farms/:farmId/pl/:period
GET /api/v1/finance/farms/:farmId/health

POST /api/v1/finance/farms/:farmId/cashflow/forecast
GET /api/v1/finance/farms/:farmId/cashflow/summary

POST /api/v1/finance/farms/:farmId/budgets/:period
GET /api/v1/finance/farms/:farmId/budgets/:period

POST /api/v1/finance/farms/:farmId/recalculate

GET /api/v1/finance/categories/costs
GET /api/v1/finance/categories/revenue
Pricing
POST /api/v1/farms/:farmId/pricing
GET /api/v1/farms/:farmId/pricing/current
GET /api/v1/farms/:farmId/pricing/versions
GET /api/v1/farms/:farmId/pricing/history

PATCH /api/v1/farms/:farmId/pricing/:tierId/suspend
PATCH /api/v1/farms/:farmId/pricing/:tierId/restore

POST /api/v1/farms/:farmId/pricing/schedule
POST /api/v1/farms/:farmId/pricing/:tierId/activate
POST /api/v1/farms/:farmId/pricing/check-scheduled
GET /api/v1/farms/:farmId/pricing/scheduled
PATCH /api/v1/farms/:farmId/pricing/:tierId/cancel-scheduled
Farm Records
POST /api/v1/farms/:farmId/records
GET /api/v1/farms/:farmId/records
GET /api/v1/farms/:farmId/records/season-summary
GET /api/v1/farms/:farmId/records/:id
PATCH /api/v1/farms/:farmId/records/:id
DELETE /api/v1/farms/:farmId/records/:id
Notifications
POST /api/v1/notifications/send
GET /api/v1/notifications/user
GET /api/v1/notifications/admin/stats
GET /api/v1/notifications/:id/status
GET /api/v1/notifications/:id
DELETE /api/v1/notifications/:id
Notification Preferences
GET /api/v1/preferences/defaults
GET /api/v1/preferences/farm/:farmId
GET /api/v1/preferences
PUT /api/v1/preferences
PATCH /api/v1/preferences/channels
PATCH /api/v1/preferences/quiet-hours
PUT /api/v1/preferences/reset
Common
POST /api/v1/common
GET /api/v1/common
GET /api/v1/common/:id
PATCH /api/v1/common/:id
DELETE /api/v1/common/:id
Health
GET /api/v1/health
Advisor
POST /api/v1/advisor/chat
Password Reset
POST /api/v1/password-reset/forgot
POST /api/v1/password-reset/validate
POST /api/v1/password-reset/reset
Poultry
Poultry Houses
GET /api/v1/farms/:farmId/poultry/houses
POST /api/v1/farms/:farmId/poultry/houses
GET /api/v1/farms/:farmId/poultry/houses/:houseId
PATCH /api/v1/farms/:farmId/poultry/houses/:houseId
PATCH /api/v1/farms/:farmId/poultry/houses/:houseId/status
DELETE /api/v1/farms/:farmId/poultry/houses/:houseId
Flocks
POST /api/v1/farms/:farmId/poultry/houses/:houseId/flocks
GET /api/v1/farms/:farmId/flocks
GET /api/v1/farms/:farmId/flocks/:flockId
PATCH /api/v1/farms/:farmId/flocks/:flockId
PATCH /api/v1/farms/:farmId/flocks/:flockId/stage
POST /api/v1/farms/:farmId/flocks/:flockId/suspend
POST /api/v1/farms/:farmId/flocks/:flockId/reactivate
POST /api/v1/farms/:farmId/flocks/:flockId/close
DELETE /api/v1/farms/:farmId/flocks/:flockId
Flock Records
POST /api/v1/farms/:farmId/flocks/:flockId/records
GET /api/v1/farms/:farmId/flocks/:flockId/records
GET /api/v1/farms/:farmId/flocks/:flockId/records/:recordId
PATCH /api/v1/farms/:farmId/flocks/:flockId/records/:recordId
DELETE /api/v1/farms/:farmId/flocks/:flockId/records/:recordId
Flock Analytics
GET /api/v1/farms/:farmId/flocks/:flockId/summary
GET /api/v1/farms/:farmId/flocks/:flockId/mortality-breakdown
GET /api/v1/farms/:farmId/flocks/:flockId/feed-efficiency
GET /api/v1/farms/:farmId/flocks/:flockId/egg-production-trend
GET /api/v1/farms/:farmId/flocks/:flockId/growth-trend
GET /api/v1/farms/:farmId/flocks/:flockId/forecast
Flock Insights
GET /api/v1/farms/:farmId/flocks/:flockId/insights
Recommendations
GET /api/v1/farms/:farmId/flocks/:flockId/recommendations
Medications
GET /api/v1/farms/:farmId/flocks/:flockId/medications
POST /api/v1/farms/:farmId/flocks/:flockId/medications
GET /api/v1/farms/:farmId/flocks/:flockId/medications/:medicationId
PATCH /api/v1/farms/:farmId/flocks/:flockId/medications/:medicationId
PATCH /api/v1/farms/:farmId/flocks/:flockId/medications/:medicationId/complete
PATCH /api/v1/farms/:farmId/flocks/:flockId/medications/:medicationId/cancel
DELETE /api/v1/farms/:farmId/flocks/:flockId/medications/:medicationId
Vaccinations
Vaccination Records
POST /api/v1/farms/:farmId/flocks/:flockId/vaccinations/records
GET /api/v1/farms/:farmId/flocks/:flockId/vaccinations/records
GET /api/v1/farms/:farmId/flocks/:flockId/vaccinations/records/:recordId
PATCH /api/v1/farms/:farmId/flocks/:flockId/vaccinations/records/:recordId
DELETE /api/v1/farms/:farmId/flocks/:flockId/vaccinations/records/:recordId
Vaccination Schedules
POST /api/v1/farms/:farmId/flocks/:flockId/vaccinations/schedules
GET /api/v1/farms/:farmId/flocks/:flockId/vaccinations/schedules
GET /api/v1/farms/:farmId/flocks/:flockId/vaccinations/schedules/upcoming
GET /api/v1/farms/:farmId/flocks/:flockId/vaccinations/schedules/overdue
GET /api/v1/farms/:farmId/flocks/:flockId/vaccinations/schedules/:scheduleId
PATCH /api/v1/farms/:farmId/flocks/:flockId/vaccinations/schedules/:scheduleId
POST /api/v1/farms/:farmId/flocks/:flockId/vaccinations/schedules/:scheduleId/missed
POST /api/v1/farms/:farmId/flocks/:flockId/vaccinations/schedules/:scheduleId/can

here is github link
https://github.com/muiruridennis/agrosense
//flock service
let me paste different services
import {
BadRequestException,
ConflictException,
ForbiddenException,
Injectable,
NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';

import { Flock } from './entities/flock.entity';
import { FlockStage, FlockStatus } from './enums';

import {
CloseFlockDto,
CreateFlockDto,
UpdateFlockDto,
} from './dtos/flock.dto';

import { PoultryHousesService } from '../poultry-houses/poultry-houses.service';

@Injectable()
export class FlockService {
constructor(
@InjectRepository(Flock)
private readonly flockRepo: Repository<Flock>,

    private readonly poultryHousesService: PoultryHousesService,

    private readonly dataSource: DataSource,

) {}

// ═══════════════════════════════════════════════════════════════════════
// CREATE
// ═══════════════════════════════════════════════════════════════════════

async createFlock(
farmId: string,
houseId: string,
dto: CreateFlockDto,
): Promise<Flock> {
// This simultaneously verifies:
// 1. house exists
// 2. house belongs to farm
const house = await this.poultryHousesService.getHouse(houseId, farmId);

    // Verifies:
    // - not occupied
    // - not under maintenance
    // - not decommissioned
    // - rest period completed
    await this.poultryHousesService.assertAvailableForPlacement(house.id);

    // Capacity is a house-level invariant and belongs here because
    // we're placing a flock into the house.
    if (dto.initialCount > house.capacity) {
      throw new BadRequestException(
        `Flock contains ${dto.initialCount} birds, but house "${house.name}" ` +
          `has a capacity of ${house.capacity}`,
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const flockRepo = manager.getRepository(Flock);

      const flock = flockRepo.create({
        houseId: house.id,

        name: dto.name?.trim() || null,

        type: dto.type,
        breed: dto.breed.trim(),

        status: FlockStatus.ACTIVE,
        stage: dto.stage ?? FlockStage.PLACED,

        initialCount: dto.initialCount,
        currentCount: dto.initialCount,

        placementDate: new Date(dto.placementDate),

        ageAtPlacementWeeks: dto.ageAtPlacementWeeks ?? 0,

        notes: dto.notes?.trim() || null,
      });

      const savedFlock = await flockRepo.save(flock);

      // Both flock creation and house occupancy happen
      // inside the same transaction.
      await this.poultryHousesService.markOccupied(
        house.id,
        savedFlock.id,
        manager,
      );

      return savedFlock;
    });

}

// ═══════════════════════════════════════════════════════════════════════
// READ MANY
// ═══════════════════════════════════════════════════════════════════════

async getFlocks(farmId: string, status?: FlockStatus): Promise<Flock[]> {
const houses = await this.poultryHousesService.getHouses(farmId);

    const houseIds = houses.map((house) => house.id);

    if (!houseIds.length) {
      return [];
    }

    const query = this.flockRepo
      .createQueryBuilder('flock')
      .leftJoinAndSelect('flock.house', 'house')
      .where('flock.houseId IN (:...houseIds)', {
        houseIds,
      });

    if (status) {
      query.andWhere('flock.status = :status', {
        status,
      });
    }

    return query.orderBy('flock.placementDate', 'DESC').getMany();

}

// ═══════════════════════════════════════════════════════════════════════
// READ ONE
// ═══════════════════════════════════════════════════════════════════════

async getFlock(flockId: string, farmId?: string): Promise<Flock> {
const flock = await this.flockRepo.findOne({
where: {
id: flockId,
},
relations: {
house: true,
},
});

    if (!flock) {
      throw new NotFoundException(`Flock ${flockId} not found`);
    }

    if (farmId && flock.house.farmId !== farmId) {
      throw new ForbiddenException(
        'This flock does not belong to the specified farm',
      );
    }

    return flock;

}

// ═══════════════════════════════════════════════════════════════════════
// POPULATION
// ═══════════════════════════════════════════════════════════════════════

async adjustPopulation(
flockId: string,
delta: number,
manager?: EntityManager,
): Promise<Flock> {
const repo = manager ? manager.getRepository(Flock) : this.flockRepo;

    const flock = await repo.findOne({
      where: {
        id: flockId,
      },
    });

    if (!flock) {
      throw new NotFoundException(`Flock ${flockId} not found`);
    }

    const newCount = flock.currentCount + delta;

    if (newCount < 0) {
      throw new BadRequestException('Population cannot be reduced below zero');
    }

    flock.currentCount = newCount;

    return repo.save(flock);

}

// ═══════════════════════════════════════════════════════════════════════
// UPDATE
// ═══════════════════════════════════════════════════════════════════════

async updateFlock(
flockId: string,
farmId: string,
dto: UpdateFlockDto,
): Promise<Flock> {
const flock = await this.getFlock(flockId, farmId);

    this.assertEditable(flock);

    if (dto.name !== undefined) {
      flock.name = dto.name.trim() || null;
    }

    if (dto.breed !== undefined) {
      flock.breed = dto.breed.trim();
    }

    if (dto.type !== undefined) {
      flock.type = dto.type;
    }

    if (dto.placementDate !== undefined) {
      flock.placementDate = new Date(dto.placementDate);
    }

    if (dto.ageAtPlacementWeeks !== undefined) {
      flock.ageAtPlacementWeeks = dto.ageAtPlacementWeeks;
    }

    if (dto.notes !== undefined) {
      flock.notes = dto.notes.trim() || null;
    }

    return this.flockRepo.save(flock);

}

// ═══════════════════════════════════════════════════════════════════════
// STAGE
// ═══════════════════════════════════════════════════════════════════════

async updateStage(
flockId: string,
farmId: string,
stage: FlockStage,
): Promise<Flock> {
const flock = await this.getFlock(flockId, farmId);

    if (flock.status === FlockStatus.CLOSED) {
      throw new ConflictException('A closed flock cannot change stage');
    }

    flock.stage = stage;

    return this.flockRepo.save(flock);

}

// ═══════════════════════════════════════════════════════════════════════
// SUSPEND
// ═══════════════════════════════════════════════════════════════════════

async suspendFlock(flockId: string, farmId: string): Promise<Flock> {
const flock = await this.getFlock(flockId, farmId);

    if (flock.status === FlockStatus.CLOSED) {
      throw new ConflictException('A closed flock cannot be suspended');
    }

    if (flock.status === FlockStatus.SUSPENDED) {
      throw new ConflictException('Flock is already suspended');
    }

    flock.status = FlockStatus.SUSPENDED;

    return this.flockRepo.save(flock);

}

// ═══════════════════════════════════════════════════════════════════════
// REACTIVATE
// ═══════════════════════════════════════════════════════════════════════

async reactivateFlock(flockId: string, farmId: string): Promise<Flock> {
const flock = await this.getFlock(flockId, farmId);

    if (flock.status === FlockStatus.CLOSED) {
      throw new ConflictException('A closed flock cannot be reactivated');
    }

    if (flock.status === FlockStatus.ACTIVE) {
      throw new ConflictException('Flock is already active');
    }

    flock.status = FlockStatus.ACTIVE;

    return this.flockRepo.save(flock);

}

// ═══════════════════════════════════════════════════════════════════════
// CLOSE
// ═══════════════════════════════════════════════════════════════════════

async closeFlock(
flockId: string,
farmId: string,
dto: CloseFlockDto,
): Promise<Flock> {
const flock = await this.getFlock(flockId, farmId);

    if (flock.status === FlockStatus.CLOSED) {
      throw new ConflictException('Flock is already closed');
    }

    return this.dataSource.transaction(async (manager) => {
      const flockRepo = manager.getRepository(Flock);

      flock.status = FlockStatus.CLOSED;
      flock.closedAt = new Date();

      flock.closureReason = dto.reason?.trim() || null;

      const savedFlock = await flockRepo.save(flock);

      await this.poultryHousesService.markVacated(flock.houseId, manager);

      return savedFlock;
    });

}

// ═══════════════════════════════════════════════════════════════════════
// DELETE
// ═══════════════════════════════════════════════════════════════════════

async deleteFlock(flockId: string, farmId: string): Promise<void> {
const flock = await this.getFlock(flockId, farmId);

    if (flock.status !== FlockStatus.CLOSED) {
      throw new ConflictException('Only closed flocks can be deleted');
    }

    await this.flockRepo.remove(flock);

}

// ═══════════════════════════════════════════════════════════════════════
// PRIVATE
// ═══════════════════════════════════════════════════════════════════════

private assertEditable(flock: Flock): void {
if (flock.status === FlockStatus.CLOSED) {
throw new ConflictException('A closed flock cannot be modified');
}
}

async getFlocksForFarms(
farmIds: string[],
status?: FlockStatus,
): Promise<Flock[]> {
if (!farmIds.length) return [];

    const houses = await this.poultryHousesService.getHousesForFarms(farmIds);
    const houseIds = houses.map((house) => house.id);

    if (!houseIds.length) return [];

    const query = this.flockRepo
      .createQueryBuilder('flock')
      .leftJoinAndSelect('flock.house', 'house')
      .where('flock.houseId IN (:...houseIds)', { houseIds });

    if (status) {
      query.andWhere('flock.status = :status', { status });
    }

    return query.orderBy('flock.placementDate', 'DESC').getMany();

}
}
// flock record service
import {
BadRequestException,
ConflictException,
ForbiddenException,
Injectable,
NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { FlockRecord } from './entities/flock-record.entity';
import { EggCollection } from './entities/egg-collection.entity';
import { GrowthRecord } from './entities/growth-record.entity';

import { CreateFlockRecordDto } from './dtos/create-flock-record.dto';
import { UpdateFlockRecordDto } from './dtos/update-flock-record.dto';
import { resolveEggCount } from './utils/eggQuantity.util';
import { resolveAverageWeightKg } from './utils/growth-weight.util';

import { FlockService } from '../flock/flock.service';
import { Flock } from '../flock/entities/flock.entity';
import {
FlockCapability,
FlockStatus,
FLOCK_CAPABILITIES,
} from '../flock/enums';

@Injectable()
export class FlockRecordsService {
constructor(
@InjectRepository(FlockRecord)
private readonly recordRepo: Repository<FlockRecord>,

    private readonly flockService: FlockService,

    private readonly dataSource: DataSource,

) {}

// ═══════════════════════════════════════════════════════════════════════
// CREATE
// ═══════════════════════════════════════════════════════════════════════

async createRecord(
flockId: string,
farmId: string,
dto: CreateFlockRecordDto,
): Promise<FlockRecord> {
const flock = await this.flockService.getFlock(flockId, farmId);

    this.assertFlockCanReceiveRecords(flock);
    this.validateProductionData(flock, dto);

    const mortalityCount = dto.mortalityCount ?? 0;
    const cullingCount = dto.cullingCount ?? 0;

    this.validatePopulationChange(flock, mortalityCount, cullingCount);
    this.validateCulling(cullingCount, dto.cullingReason);

    // Resolved before opening the transaction — ambiguous input should
    // fail fast, not after we've already started writing.
    const morningEggs = resolveEggCount(dto.eggCollection?.morning);
    const afternoonEggs = resolveEggCount(dto.eggCollection?.afternoon);
    const eveningEggs = resolveEggCount(dto.eggCollection?.evening);

    let resolvedWeightKg: number | null = null;
    if (dto.growthRecord) {
      resolvedWeightKg = resolveAverageWeightKg(dto.growthRecord);
      if (resolvedWeightKg === null) {
        throw new BadRequestException(
          'averageWeightKg or totalSampleWeightKg + sampleSize is required to record growth data',
        );
      }
    }

    return this.dataSource.transaction(async (manager) => {
      const recordRepo = manager.getRepository(FlockRecord);

      const existing = await recordRepo.findOne({
        where: {
          flockId,
          recordDate: new Date(dto.recordDate),
        },
      });

      if (existing) {
        throw new ConflictException(
          `A flock record already exists for ${dto.recordDate}`,
        );
      }

      // ─────────────────────────────────────────────────────────────────
      // EGG COLLECTION (layers / kienyeji)
      // ─────────────────────────────────────────────────────────────────

      const eggCollection = dto.eggCollection
        ? Object.assign(new EggCollection(), {
            morningEggs,
            afternoonEggs,
            eveningEggs,
          })
        : null;

      // ─────────────────────────────────────────────────────────────────
      // GROWTH RECORD (layers / broilers / kienyeji)
      // ─────────────────────────────────────────────────────────────────

      const growthRecord = dto.growthRecord
        ? Object.assign(new GrowthRecord(), {
            averageWeightKg: resolvedWeightKg,
            sampleSize: dto.growthRecord.sampleSize ?? null,
            notes: dto.growthRecord.notes?.trim() || null,
          })
        : null;

      // ─────────────────────────────────────────────────────────────────
      // RECORD
      // ─────────────────────────────────────────────────────────────────

      const record = recordRepo.create({
        flockId,

        recordDate: new Date(`${dto.recordDate}T00:00:00.000Z`),

        mortalityCount,
        cullingCount,

        cullingReason: dto.cullingReason?.trim() || null,

        feedConsumedKg: dto.feedConsumedKg,

        feedType: dto.feedType?.trim() || null,

        waterConsumedLitres: dto.waterConsumedLitres ?? null,

        sickCount: dto.sickCount ?? 0,

        healthNotes: dto.healthNotes?.trim() || null,

        houseTemperatureCelsius: dto.houseTemperatureCelsius ?? null,

        notes: dto.notes?.trim() || null,

        eggCollection,

        growthRecord,
      });

      const savedRecord = await recordRepo.save(record);

      // ─────────────────────────────────────────────────────────────────
      // UPDATE FLOCK POPULATION
      // ─────────────────────────────────────────────────────────────────

      const populationReduction = mortalityCount + cullingCount;

      if (populationReduction > 0) {
        await this.flockService.adjustPopulation(
          flockId,
          -populationReduction,
          manager,
        );
      }

      return savedRecord;
    });

}

// ═══════════════════════════════════════════════════════════════════════
// READ MANY
// ═══════════════════════════════════════════════════════════════════════

async getRecords(flockId: string, farmId: string): Promise<FlockRecord[]> {
await this.flockService.getFlock(flockId, farmId);

    return this.recordRepo.find({
      where: {
        flockId,
      },
      order: {
        recordDate: 'DESC',
      },
    });

}

// ═══════════════════════════════════════════════════════════════════════
// READ ONE
// ═══════════════════════════════════════════════════════════════════════

async getRecord(recordId: string, flockId: string): Promise<FlockRecord> {
const record = await this.recordRepo.findOne({
where: {
id: recordId,
},
relations: {
flock: {
house: true,
},
},
});

    if (!record) {
      throw new NotFoundException(`Flock record ${recordId} not found`);
    }

    if (record.flock.id !== flockId) {
      throw new ForbiddenException(
        'This flock record does not belong to the specified flock',
      );
    }

    return record;

}

// ═══════════════════════════════════════════════════════════════════════
// UPDATE
// ═══════════════════════════════════════════════════════════════════════

async updateRecord(
recordId: string,
flockId: string,
farmId: string,
dto: UpdateFlockRecordDto,
): Promise<FlockRecord> {
const existing = await this.getRecord(recordId, flockId);

    const flock = await this.flockService.getFlock(existing.flockId, farmId);

    this.assertFlockCanReceiveRecords(flock);
    this.validateProductionData(flock, dto);

    // ─────────────────────────────────────────────────────────────────────
    // POPULATION
    // ─────────────────────────────────────────────────────────────────────

    const oldPopulationReduction =
      existing.mortalityCount + existing.cullingCount;

    const newMortalityCount = dto.mortalityCount ?? existing.mortalityCount;

    const newCullingCount = dto.cullingCount ?? existing.cullingCount;

    const newPopulationReduction = newMortalityCount + newCullingCount;

    this.validateCulling(
      newCullingCount,
      dto.cullingReason ?? existing.cullingReason ?? undefined,
    );

    const populationDelta = newPopulationReduction - oldPopulationReduction;

    if (populationDelta > 0 && populationDelta > flock.currentCount) {
      throw new BadRequestException(
        'Population change would reduce the flock below zero',
      );
    }

    // Fail-fast resolution, same principle as createRecord — only for
    // sessions/fields the caller actually touched.
    const morningEggs =
      dto.eggCollection?.morning !== undefined
        ? resolveEggCount(dto.eggCollection.morning)
        : undefined;
    const afternoonEggs =
      dto.eggCollection?.afternoon !== undefined
        ? resolveEggCount(dto.eggCollection.afternoon)
        : undefined;
    const eveningEggs =
      dto.eggCollection?.evening !== undefined
        ? resolveEggCount(dto.eggCollection.evening)
        : undefined;

    // null = caller sent growthRecord but only touched notes/sampleSize,
    // not a weight — valid only when a growth record already exists.
    const resolvedWeightKg = dto.growthRecord
      ? resolveAverageWeightKg(dto.growthRecord)
      : undefined;

    if (
      dto.growthRecord &&
      resolvedWeightKg === null &&
      !existing.growthRecord
    ) {
      throw new BadRequestException(
        'averageWeightKg or totalSampleWeightKg + sampleSize is required to create a growth record',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const recordRepo = manager.getRepository(FlockRecord);

      const record = await recordRepo.findOne({
        where: {
          id: recordId,
        },
        relations: {
          eggCollection: true,
          growthRecord: true,
        },
      });

      if (!record) {
        throw new NotFoundException(`Flock record ${recordId} not found`);
      }

      // ─────────────────────────────────────────────────────────────────
      // DATE
      // ─────────────────────────────────────────────────────────────────

      if (dto.recordDate !== undefined) {
        const currentDate = this.toDateString(record.recordDate);

        if (dto.recordDate !== currentDate) {
          const duplicate = await recordRepo.findOne({
            where: {
              flockId: record.flockId,
              recordDate: new Date(`${dto.recordDate}T00:00:00.000Z`),
            },
          });

          if (duplicate) {
            throw new ConflictException(
              `A flock record already exists for ${dto.recordDate}`,
            );
          }

          record.recordDate = new Date(`${dto.recordDate}T00:00:00.000Z`);
        }
      }

      // ─────────────────────────────────────────────────────────────────
      // POPULATION
      // ─────────────────────────────────────────────────────────────────

      record.mortalityCount = newMortalityCount;
      record.cullingCount = newCullingCount;

      if (dto.cullingReason !== undefined) {
        record.cullingReason = dto.cullingReason.trim() || null;
      }

      // ─────────────────────────────────────────────────────────────────
      // FEED
      // ─────────────────────────────────────────────────────────────────

      if (dto.feedConsumedKg !== undefined) {
        record.feedConsumedKg = dto.feedConsumedKg;
      }

      if (dto.feedType !== undefined) {
        record.feedType = dto.feedType.trim() || null;
      }

      // ─────────────────────────────────────────────────────────────────
      // WATER
      // ─────────────────────────────────────────────────────────────────

      if (dto.waterConsumedLitres !== undefined) {
        record.waterConsumedLitres = dto.waterConsumedLitres;
      }

      // ─────────────────────────────────────────────────────────────────
      // EGG COLLECTION
      // ─────────────────────────────────────────────────────────────────

      if (dto.eggCollection) {
        if (!record.eggCollection) {
          record.eggCollection = new EggCollection();
        }
        if (morningEggs !== undefined)
          record.eggCollection.morningEggs = morningEggs;
        if (afternoonEggs !== undefined)
          record.eggCollection.afternoonEggs = afternoonEggs;
        if (eveningEggs !== undefined)
          record.eggCollection.eveningEggs = eveningEggs;
      }

      // ─────────────────────────────────────────────────────────────────
      // GROWTH RECORD
      // ─────────────────────────────────────────────────────────────────

      if (dto.growthRecord) {
        if (!record.growthRecord) {
          // resolvedWeightKg can't be null here — guarded above, before
          // the transaction opened.
          record.growthRecord = Object.assign(new GrowthRecord(), {
            averageWeightKg: resolvedWeightKg,
          });
        } else if (
          resolvedWeightKg !== null &&
          resolvedWeightKg !== undefined
        ) {
          record.growthRecord.averageWeightKg = resolvedWeightKg;
        }

        if (dto.growthRecord.sampleSize !== undefined) {
          record.growthRecord.sampleSize = dto.growthRecord.sampleSize;
        }
        if (dto.growthRecord.notes !== undefined) {
          record.growthRecord.notes = dto.growthRecord.notes.trim() || null;
        }
      }

      // ─────────────────────────────────────────────────────────────────
      // HEALTH
      // ─────────────────────────────────────────────────────────────────

      if (dto.sickCount !== undefined) {
        record.sickCount = dto.sickCount;
      }

      if (dto.healthNotes !== undefined) {
        record.healthNotes = dto.healthNotes.trim() || null;
      }

      // ─────────────────────────────────────────────────────────────────
      // ENVIRONMENT
      // ─────────────────────────────────────────────────────────────────

      if (dto.houseTemperatureCelsius !== undefined) {
        record.houseTemperatureCelsius = dto.houseTemperatureCelsius;
      }

      // ─────────────────────────────────────────────────────────────────
      // NOTES
      // ─────────────────────────────────────────────────────────────────

      if (dto.notes !== undefined) {
        record.notes = dto.notes.trim() || null;
      }

      // ─────────────────────────────────────────────────────────────────
      // SAVE + UPDATE FLOCK POPULATION
      // ─────────────────────────────────────────────────────────────────

      const savedRecord = await recordRepo.save(record);

      if (populationDelta !== 0) {
        await this.flockService.adjustPopulation(
          record.flockId,
          -populationDelta,
          manager,
        );
      }

      return savedRecord;
    });

}

// ═══════════════════════════════════════════════════════════════════════
// DELETE
// ═══════════════════════════════════════════════════════════════════════

async deleteRecord(
recordId: string,
flockId: string,
farmId: string,
): Promise<{ message: string }> {
const existing = await this.getRecord(recordId, flockId);

    const flock = await this.flockService.getFlock(existing.flockId, farmId);

    this.assertFlockCanReceiveRecords(flock);

    const populationReduction = existing.mortalityCount + existing.cullingCount;

    await this.dataSource.transaction(async (manager) => {
      const recordRepo = manager.getRepository(FlockRecord);

      const record = await recordRepo.findOne({
        where: {
          id: recordId,
        },
      });

      if (!record) {
        throw new NotFoundException(`Flock record ${recordId} not found`);
      }

      await recordRepo.remove(record);

      if (populationReduction > 0) {
        await this.flockService.adjustPopulation(
          record.flockId,
          populationReduction,
          manager,
        );
      }
    });

    return {
      message: `Flock record ${recordId} deleted successfully`,
    };

}

// ═══════════════════════════════════════════════════════════════════════
// ANALYTICS SUPPORT — read-only, called by FlockAnalyticsService only.
// getCumulativeStats returns COMMON stats only (mortality, culls, feed,
// record count). Egg and weight stats are per-dimension methods, not
// bolted onto the common one — a layer-only field doesn't belong in a
// method every flock type calls.
// ═══════════════════════════════════════════════════════════════════════

async getCumulativeStats(
flockId: string,
farmId: string,
): Promise<{
totalMortality: number;
totalCulls: number;
totalFeedKg: number;
recordCount: number;
}> {
await this.flockService.getFlock(flockId, farmId);

    const result = await this.recordRepo
      .createQueryBuilder('r')
      .select('COALESCE(SUM(r.mortalityCount), 0)', 'totalMortality')
      .addSelect('COALESCE(SUM(r.cullingCount), 0)', 'totalCulls')
      .addSelect('COALESCE(SUM(r.feedConsumedKg), 0)', 'totalFeedKg')
      .addSelect('COUNT(*)', 'recordCount')
      .where('r.flockId = :flockId', { flockId })
      .getRawOne();

    return {
      totalMortality: parseInt(result.totalMortality, 10),
      totalCulls: parseInt(result.totalCulls, 10),
      totalFeedKg: parseFloat(result.totalFeedKg),
      recordCount: parseInt(result.recordCount, 10),
    };

}

async getEggStats(
flockId: string,
farmId: string,
): Promise<{ totalEggs: number }> {
await this.flockService.getFlock(flockId, farmId);

    const result = await this.recordRepo
      .createQueryBuilder('r')
      .leftJoin('r.eggCollection', 'egg')
      .select('COALESCE(SUM(egg.morningEggs), 0)', 'morning')
      .addSelect('COALESCE(SUM(egg.afternoonEggs), 0)', 'afternoon')
      .addSelect('COALESCE(SUM(egg.eveningEggs), 0)', 'evening')
      .where('r.flockId = :flockId', { flockId })
      .getRawOne();

    return {
      totalEggs:
        parseInt(result.morning, 10) +
        parseInt(result.afternoon, 10) +
        parseInt(result.evening, 10),
    };

}

async getWeightStats(
flockId: string,
farmId: string,
): Promise<{
firstWeighedRecord: { recordDate: Date; averageWeightKg: number } | null;
latestWeighedRecord: { recordDate: Date; averageWeightKg: number } | null;
}> {
await this.flockService.getFlock(flockId, farmId);

    const firstWeighed = await this.recordRepo
      .createQueryBuilder('r')
      .innerJoinAndSelect('r.growthRecord', 'growth')
      .where('r.flockId = :flockId', { flockId })
      .orderBy('r.recordDate', 'ASC')
      .getOne();

    const latestWeighed = await this.recordRepo
      .createQueryBuilder('r')
      .innerJoinAndSelect('r.growthRecord', 'growth')
      .where('r.flockId = :flockId', { flockId })
      .orderBy('r.recordDate', 'DESC')
      .getOne();

    return {
      firstWeighedRecord: firstWeighed?.growthRecord
        ? {
            recordDate: firstWeighed.recordDate,
            averageWeightKg: firstWeighed.growthRecord.averageWeightKg,
          }
        : null,
      latestWeighedRecord: latestWeighed?.growthRecord
        ? {
            recordDate: latestWeighed.recordDate,
            averageWeightKg: latestWeighed.growthRecord.averageWeightKg,
          }
        : null,
    };

}

async getCullingReasonBreakdown(
flockId: string,
farmId: string,
): Promise<{ reason: string; count: number }[]> {
await this.flockService.getFlock(flockId, farmId);

    const rows = await this.recordRepo
      .createQueryBuilder('r')
      .select("COALESCE(r.cullingReason, 'unspecified')", 'reason')
      .addSelect('SUM(r.cullingCount)', 'count')
      .where('r.flockId = :flockId', { flockId })
      .andWhere('r.cullingCount > 0')
      .groupBy('r.cullingReason')
      .getRawMany();

    return rows.map((row) => ({
      reason: row.reason,
      count: parseInt(row.count, 10),
    }));

}

async getRecentRecords(
flockId: string,
farmId: string,
limit = 14,
): Promise<FlockRecord[]> {
await this.flockService.getFlock(flockId, farmId);

    return this.recordRepo.find({
      where: { flockId },
      order: { recordDate: 'DESC' },
      take: limit,
    });

}

async getCumulativeLossBefore(
flockId: string,
farmId: string,
beforeDate: Date,
): Promise<{ mortality: number; culls: number }> {
await this.flockService.getFlock(flockId, farmId);

    const result = await this.recordRepo
      .createQueryBuilder('r')
      .select('COALESCE(SUM(r.mortalityCount), 0)', 'mortality')
      .addSelect('COALESCE(SUM(r.cullingCount), 0)', 'culls')
      .where('r.flockId = :flockId', { flockId })
      .andWhere('r.recordDate < :beforeDate', { beforeDate })
      .getRawOne();

    return {
      mortality: parseInt(result.mortality, 10),
      culls: parseInt(result.culls, 10),
    };

}

// ═══════════════════════════════════════════════════════════════════════
// PRIVATE HELPERS
// ═══════════════════════════════════════════════════════════════════════

private toDateString(date: Date): string {
return date.toISOString().slice(0, 10);
}

private assertFlockCanReceiveRecords(flock: Flock): void {
if (flock.status === FlockStatus.CLOSED) {
throw new ConflictException(
'A closed flock cannot receive production records',
);
}
}

private validatePopulationChange(
flock: Flock,
mortalityCount: number,
cullingCount: number,
): void {
const reduction = mortalityCount + cullingCount;

    if (reduction > flock.currentCount) {
      throw new BadRequestException(
        `Population reduction (${reduction}) cannot exceed the flock's current population (${flock.currentCount})`,
      );
    }

}

private validateCulling(cullingCount: number, cullingReason?: string): void {
if (cullingCount > 0 && !cullingReason?.trim()) {
throw new BadRequestException(
'Culling reason is required when culling birds',
);
}

    if (cullingCount === 0 && cullingReason?.trim()) {
      throw new BadRequestException(
        'Culling reason cannot be provided when culling count is zero',
      );
    }

}

/\*\*

- Capability-based, not type-based — this is what actually fixes the
- Kienyeji problem. A flock's type determines which capabilities apply
- (FLOCK_CAPABILITIES map in flock/enums), and this only checks whether
- the submitted data matches those capabilities. BREEDERS currently has
- an empty capability list, so any production data submitted for a
- breeder flock is rejected until that's defined.
  \*/
  private validateProductionData(
  flock: Flock,
  dto: CreateFlockRecordDto | UpdateFlockRecordDto,
  ): void {
  const capabilities = FLOCK_CAPABILITIES[flock.type];


    const hasEggData = dto.eggCollection !== undefined;
    const hasGrowthData = dto.growthRecord !== undefined;

    if (hasEggData && !capabilities.includes(FlockCapability.EGG_PRODUCTION)) {
      throw new BadRequestException(
        `Egg collection cannot be recorded for a ${flock.type} flock`,
      );
    }

    if (
      hasGrowthData &&
      !capabilities.includes(FlockCapability.GROWTH_TRACKING)
    ) {
      throw new BadRequestException(
        `Growth data cannot be recorded for a ${flock.type} flock`,
      );
    }

}
}
//flock analytic service
import { BadRequestException, Injectable } from '@nestjs/common';

import { FlockService } from '../flock/flock.service';
import { FlockRecordsService } from '../flock-records/flock-records.service';
import { FlockRecord } from '../flock-records/entities/flock-record.entity';

type ForecastConfidence = 'low' | 'moderate' | 'strong';

@Injectable()
export class FlockAnalyticsService {
constructor(
private readonly flockService: FlockService,
private readonly flockRecordsService: FlockRecordsService,
) {}

// ═══════════════════════════════════════════════════════════════════════
// SUMMARY — sectioned digest for the farmer dashboard
// ═══════════════════════════════════════════════════════════════════════

async getFlockSummary(flockId: string, farmId: string) {
const flock = await this.flockService.getFlock(flockId, farmId);

    const stats = await this.flockRecordsService.getCumulativeStats(
      flockId,
      farmId,
    );

    const eggStats = await this.flockRecordsService.getEggStats(
      flockId,
      farmId,
    );

    const weightStats = await this.flockRecordsService.getWeightStats(
      flockId,
      farmId,
    );

    const recentRecords = await this.flockRecordsService.getRecentRecords(
      flockId,
      farmId,
      7,
    );

    // getRecentRecords() orders DESC
    const latestRecord = recentRecords[0] ?? null;

    // ─────────────────────────────────────────────────────────────────────
    // AGE
    // ─────────────────────────────────────────────────────────────────────

    const placementDate = this.asDate(flock.placementDate);

    const daysSincePlacement = Math.max(
      0,
      Math.floor(
        (Date.now() - placementDate.getTime()) / 86_400_000,
      ),
    );

    const ageInDays =
      daysSincePlacement + Number(flock.ageAtPlacementWeeks ?? 0) * 7;

    // ─────────────────────────────────────────────────────────────────────
    // LATEST RECORD
    // ─────────────────────────────────────────────────────────────────────

    const todayStr = this.toDateString(new Date());

    const latestRecordDateStr = latestRecord
      ? this.toDateString(latestRecord.recordDate)
      : null;

    const isLatestRecordToday =
      latestRecordDateStr !== null &&
      latestRecordDateStr === todayStr;

    // ─────────────────────────────────────────────────────────────────────
    // EGG PRODUCTION
    // ─────────────────────────────────────────────────────────────────────

    const recordsWithEggs = recentRecords.filter(
      (record) => record.eggCollection != null,
    );

    const avgEggsPerDay7d =
      recordsWithEggs.length > 0
        ? this.round(
            recordsWithEggs.reduce(
              (sum, record) =>
                sum + Number(record.eggCollection?.totalEggs ?? 0),
              0,
            ) / recordsWithEggs.length,
            1,
          )
        : null;

    /*
     * Production rate is only meaningful when egg data exists.
     *
     * We deliberately do NOT use flock.currentCount here because that
     * represents today's population. Historical production needs the
     * population that existed at the START of that production day.
     */
    const latestEggRecord = recordsWithEggs[0] ?? null;

    let latestProductionRatePercent: number | null = null;
    let productionPopulationAtStartOfDay: number | null = null;

    if (latestEggRecord) {
      const baseline =
        await this.flockRecordsService.getCumulativeLossBefore(
          flockId,
          farmId,
          this.asDate(latestEggRecord.recordDate),
        );

      productionPopulationAtStartOfDay =
        this.calculatePopulationAtStartOfDay(
          Number(flock.initialCount),
          baseline.mortality,
          baseline.culls,
        );

      const eggsCollected = Number(
        latestEggRecord.eggCollection?.totalEggs ?? 0,
      );

      latestProductionRatePercent =
        productionPopulationAtStartOfDay > 0
          ? this.round(
              (eggsCollected / productionPopulationAtStartOfDay) * 100,
              1,
            )
          : null;
    }

    const totalEggs = Number(eggStats.totalEggs ?? 0);

    const totalTrays = Math.floor(totalEggs / 30);
    const looseEggs = totalEggs % 30;

    // ─────────────────────────────────────────────────────────────────────
    // HEALTH
    // ─────────────────────────────────────────────────────────────────────

    const totalMortality = Number(stats.totalMortality ?? 0);
    const totalCulls = Number(stats.totalCulls ?? 0);

    const populationLoss = totalMortality + totalCulls;

    // ─────────────────────────────────────────────────────────────────────
    // FEED
    // ─────────────────────────────────────────────────────────────────────

    const latestFeedKg =
      latestRecord?.feedConsumedKg != null
        ? Number(latestRecord.feedConsumedKg)
        : null;

    const totalFeedKg = Number(stats.totalFeedKg ?? 0);

    const feedPerBirdGramsLatest =
      latestFeedKg !== null && Number(flock.currentCount) > 0
        ? this.round(
            (latestFeedKg / Number(flock.currentCount)) * 1000,
            1,
          )
        : null;

    // ─────────────────────────────────────────────────────────────────────
    // RESPONSE
    // ─────────────────────────────────────────────────────────────────────

    return {
      flock: {
        id: flock.id,
        name: flock.name,
        breed: flock.breed,
        type: flock.type,
        status: flock.status,
        stage: flock.stage,

        currentCount: Number(flock.currentCount),
        initialCount: Number(flock.initialCount),

        age: {
          days: ageInDays,
          weeks: this.round(ageInDays / 7, 1),
          display: `${Math.floor(ageInDays / 7)} weeks`,
        },
      },

      production: {
        latestRecordDate: latestEggRecord
          ? this.toDateString(latestEggRecord.recordDate)
          : null,

        isLatestRecordToday: latestEggRecord
          ? this.toDateString(latestEggRecord.recordDate) === todayStr
          : false,

        latestRecordEggs: latestEggRecord
          ? Number(latestEggRecord.eggCollection?.totalEggs ?? 0)
          : null,

        /*
         * Hen-day production rate:
         *
         * eggs collected that day
         * -----------------------
         * birds present at start of day
         *
         * This is much more meaningful than dividing by today's
         * currentCount when mortality/culling occurred historically.
         */
        latestProductionRatePercent,

        populationAtStartOfProductionDay:
          productionPopulationAtStartOfDay,

        avgEggsPerDay7d,

        totalEggsCollected: totalEggs,

        trayBreakdown:
          totalEggs > 0
            ? {
                fullTrays: totalTrays,
                looseEggs,

                display:
                  looseEggs === 0
                    ? `${totalEggs} eggs = ${totalTrays} ${
                        totalTrays === 1 ? 'tray' : 'trays'
                      }`
                    : `${totalEggs} eggs = ${totalTrays} ${
                        totalTrays === 1 ? 'tray' : 'trays'
                      } + ${looseEggs} loose ${
                        looseEggs === 1 ? 'egg' : 'eggs'
                      }`,
              }
            : null,
      },

      feed: {
        latestRecordDate: latestRecord
          ? this.toDateString(latestRecord.recordDate)
          : null,

        // Always return a number, never a PostgreSQL decimal string.
        latestRecordFeedKg: latestFeedKg,

        totalFeedConsumedKg: totalFeedKg,

        feedPerBirdGramsLatest,
      },

      health: {
        totalMortality,
        totalCulls,
        populationLoss,

        mortalityPercent: this.percentOf(
          totalMortality,
          Number(flock.initialCount),
        ),

        cullingPercent: this.percentOf(
          totalCulls,
          Number(flock.initialCount),
        ),

        survivalRatePercent: this.percentOf(
          Number(flock.initialCount) - populationLoss,
          Number(flock.initialCount),
        ),
      },

      growth: weightStats.latestWeighedRecord
        ? {
            available: true,

            currentAverageWeightKg: Number(
              weightStats.latestWeighedRecord.averageWeightKg,
            ),

            weightGainKg: weightStats.firstWeighedRecord
              ? this.round(
                  Number(
                    weightStats.latestWeighedRecord.averageWeightKg,
                  ) -
                    Number(
                      weightStats.firstWeighedRecord.averageWeightKg,
                    ),
                  3,
                )
              : null,

            firstWeighedOn: weightStats.firstWeighedRecord
              ? this.toDateString(
                  weightStats.firstWeighedRecord.recordDate,
                )
              : null,

            latestWeighedOn: this.toDateString(
              weightStats.latestWeighedRecord.recordDate,
            ),
          }
        : {
            available: false,
            reason: 'No weight records logged yet',
          },

      recordsLogged: Number(stats.recordCount ?? 0),
    };

}

// ═══════════════════════════════════════════════════════════════════════
// MORTALITY / CULLING
// ═══════════════════════════════════════════════════════════════════════

async getMortalityBreakdown(flockId: string, farmId: string) {
const flock = await this.flockService.getFlock(flockId, farmId);

    const stats = await this.flockRecordsService.getCumulativeStats(
      flockId,
      farmId,
    );

    const cullingReasons =
      await this.flockRecordsService.getCullingReasonBreakdown(
        flockId,
        farmId,
      );

    const initialCount = Number(flock.initialCount);
    const currentCount = Number(flock.currentCount);

    const totalMortality = Number(stats.totalMortality ?? 0);
    const totalCulls = Number(stats.totalCulls ?? 0);

    return {
      initialCount,
      currentCount,

      totalMortality,
      totalCulls,

      mortalityPercent: this.percentOf(
        totalMortality,
        initialCount,
      ),

      cullingPercent: this.percentOf(
        totalCulls,
        initialCount,
      ),

      cullingReasons,
    };

}

// ═══════════════════════════════════════════════════════════════════════
// FEED EFFICIENCY
// ═══════════════════════════════════════════════════════════════════════

async getFeedEfficiency(flockId: string, farmId: string) {
const flock = await this.flockService.getFlock(flockId, farmId);

    const stats = await this.flockRecordsService.getCumulativeStats(
      flockId,
      farmId,
    );

    const weightStats = await this.flockRecordsService.getWeightStats(
      flockId,
      farmId,
    );

    const first = weightStats.firstWeighedRecord;
    const latest = weightStats.latestWeighedRecord;

    const canComputeFcr =
      first &&
      latest &&
      this.asDate(first.recordDate).getTime() !==
        this.asDate(latest.recordDate).getTime();

    if (canComputeFcr) {
      const firstWeight = Number(first.averageWeightKg);
      const latestWeight = Number(latest.averageWeightKg);

      const weightGainPerBirdKg = latestWeight - firstWeight;

      const totalWeightGainKg =
        weightGainPerBirdKg * Number(flock.currentCount);

      const totalFeedKg = Number(stats.totalFeedKg ?? 0);

      if (totalWeightGainKg > 0) {
        return {
          metric: 'estimated_feed_conversion_ratio' as const,

          available: true,

          value: this.round(
            totalFeedKg / totalWeightGainKg,
            2,
          ),

          caveat:
            'Approximate — uses current flock size as a stand-in for the birds present across the whole weighing window. Any mortality or culling in that window means the real FCR is somewhat worse than this figure.',

          basis: {
            totalFeedKg,

            weightGainPerBirdKg: this.round(
              weightGainPerBirdKg,
              3,
            ),

            birdsAssumed: Number(flock.currentCount),

            firstWeighedOn: this.toDateString(first.recordDate),

            latestWeighedOn: this.toDateString(latest.recordDate),
          },
        };
      }
    }

    // ─────────────────────────────────────────────────────────────────────
    // LAYER / EGG EFFICIENCY
    // ─────────────────────────────────────────────────────────────────────

    const eggStats = await this.flockRecordsService.getEggStats(
      flockId,
      farmId,
    );

    const totalEggs = Number(eggStats.totalEggs ?? 0);
    const totalFeedKg = Number(stats.totalFeedKg ?? 0);

    if (totalEggs > 0) {
      const dozenCount = totalEggs / 12;

      return {
        metric: 'feed_per_dozen_eggs' as const,

        available: true,

        value: this.round(
          totalFeedKg / dozenCount,
          2,
        ),

        basis: {
          totalFeedKg,
          totalEggs,
          dozensProduced: this.round(dozenCount, 2),
        },
      };
    }

    return {
      metric: null,

      available: false,

      reason:
        'Not enough data yet — need at least two weighed records showing weight gain, or some eggs collected',
    };

}

// ═══════════════════════════════════════════════════════════════════════
// EGG PRODUCTION TREND
//
// Relevant to layers / kienyeji.
// ═══════════════════════════════════════════════════════════════════════

async getEggProductionTrend(
flockId: string,
farmId: string,
days = 7,
) {
const flock = await this.flockService.getFlock(
flockId,
farmId,
);

    const records =
      await this.flockRecordsService.getRecentRecords(
        flockId,
        farmId,
        days,
      );

    const withEggs = records
      .filter((record) => record.eggCollection != null)
      .reverse();

    if (withEggs.length === 0) {
      return {
        available: false,
        reason: 'No egg collections in the selected window',
      };
    }

    const windowStart = this.asDate(
      withEggs[0].recordDate,
    );

    const baseline =
      await this.flockRecordsService.getCumulativeLossBefore(
        flockId,
        farmId,
        windowStart,
      );

    let runningLoss =
      Number(baseline.mortality) +
      Number(baseline.culls);

    const daily = withEggs.map((record) => {
      const populationAtStartOfDay =
        this.calculatePopulationAtStartOfDay(
          Number(flock.initialCount),
          0,
          runningLoss,
        );

      const totalEggs = Number(
        record.eggCollection?.totalEggs ?? 0,
      );

      const productionRatePercent =
        this.calculateProductionRate(
          totalEggs,
          populationAtStartOfDay,
        );

      /*
       * Losses occurring on this day affect the population
       * from the following day onward.
       */
      runningLoss +=
        Number(record.mortalityCount ?? 0) +
        Number(record.cullingCount ?? 0);

      return {
        recordDate: this.toDateString(record.recordDate),

        totalEggs,

        trays: this.round(
          Number(
            record.eggCollection?.totalTrayEquivalent ?? 0,
          ),
          2,
        ),

        populationAtStartOfDay,

        productionRatePercent,
      };
    });

    const avgEggsPerDay =
      daily.reduce(
        (sum, item) => sum + item.totalEggs,
        0,
      ) / daily.length;

    return {
      available: true,

      windowDays: daily.length,

      daily,

      avgEggsPerDay: this.round(
        avgEggsPerDay,
        1,
      ),

      projectedEggsPerWeek: Math.round(
        avgEggsPerDay * 7,
      ),
    };

}

// ═══════════════════════════════════════════════════════════════════════
// GROWTH TREND
//
// Uses averageWeightKg directly from FlockRecord.
// ═══════════════════════════════════════════════════════════════════════

async getGrowthTrend(
flockId: string,
farmId: string,
days = 14,
) {
await this.flockService.getFlock(
flockId,
farmId,
);

    const records =
      await this.flockRecordsService.getRecentRecords(
        flockId,
        farmId,
        days,
      );

    const weighed = records
      .filter(
        (record) => record.growthRecord?.averageWeightKg != null,
      )
      .reverse();

    if (weighed.length === 0) {
      return {
        available: false,
        reason: 'No weight records in the selected window',
      };
    }

    const daily = weighed.map((record, index) => {
      const averageWeightKg = Number(
        record.growthRecord?.averageWeightKg,
      );

      const previous =
        index > 0
          ? weighed[index - 1]
          : null;

      if (!previous) {
        return {
          recordDate: this.toDateString(
            record.recordDate,
          ),

          averageWeightKg,

          dailyGainKg: null,
        };
      }

      const daysSincePrevious = Math.max(
        1,
        Math.round(
          (
            this.asDate(record.recordDate).getTime() -
            this.asDate(previous.recordDate).getTime()
          ) /
            86_400_000,
        ),
      );

      const previousWeightKg = Number(
        previous.growthRecord?.averageWeightKg,
      );

      const gainKg =
        averageWeightKg - previousWeightKg;

      return {
        recordDate: this.toDateString(
          record.recordDate,
        ),

        averageWeightKg,

        dailyGainKg: this.round(
          gainKg / daysSincePrevious,
          3,
        ),
      };
    });

    return {
      available: true,

      windowDays: weighed.length,

      daily,
    };

}

// ═══════════════════════════════════════════════════════════════════════
// GROWTH FORECAST
// ═══════════════════════════════════════════════════════════════════════

async forecastGrowth(
flockId: string,
farmId: string,
targetWeightKg: number,
) {
if (
!Number.isFinite(targetWeightKg) ||
targetWeightKg <= 0
) {
throw new BadRequestException(
'targetWeightKg must be a positive number',
);
}

    await this.flockService.getFlock(
      flockId,
      farmId,
    );

    const records =
      await this.flockRecordsService.getRecentRecords(
        flockId,
        farmId,
        14,
      );

    const weighed = records
      .filter(
        (record) => record.growthRecord?.averageWeightKg != null,
      )
      .reverse();

    if (weighed.length < 2) {
      return {
        available: false,

        reason:
          'Need at least two weighed records to project a growth trend',
      };
    }

    const oldest = weighed[0];
    const newest =
      weighed[weighed.length - 1];

    const daysBetween = Math.max(
      1,
      Math.round(
        (
          this.asDate(
            newest.recordDate,
          ).getTime() -
          this.asDate(
            oldest.recordDate,
          ).getTime()
        ) /
          86_400_000,
      ),
    );

    const oldestWeightKg = Number(
      oldest.growthRecord?.averageWeightKg,
    );

    const newestWeightKg = Number(
      newest.growthRecord?.averageWeightKg,
    );

    const dailyGainKg =
      (newestWeightKg - oldestWeightKg) /
      daysBetween;

    const confidence =
      this.forecastConfidence(
        weighed.length,
      );

    if (dailyGainKg <= 0) {
      return {
        available: false,

        reason:
          'No positive weight gain in recent records — worth checking for a health or feed issue before trusting a forecast',
      };
    }

    const remainingKg =
      targetWeightKg - newestWeightKg;

    if (remainingKg <= 0) {
      return {
        available: true,

        confidence,

        alreadyAtTarget: true,

        currentAvgWeightKg:
          newestWeightKg,

        targetWeightKg,
      };
    }

    const estimatedDaysToTarget =
      Math.ceil(
        remainingKg / dailyGainKg,
      );

    return {
      available: true,

      confidence,

      alreadyAtTarget: false,

      currentAvgWeightKg:
        newestWeightKg,

      targetWeightKg,

      observedDailyGainKg:
        this.round(dailyGainKg, 3),

      estimatedDaysToTarget,

      estimatedReadyDate: new Date(
        Date.now() +
          estimatedDaysToTarget *
            86_400_000,
      ),
    };

}

// ═══════════════════════════════════════════════════════════════════════
// PRIVATE — POPULATION / PRODUCTION
// ═══════════════════════════════════════════════════════════════════════

/\*\*

- Reconstructs how many birds were alive at the START of a particular
- production day.
-
- Important:
-
- initialCount
- - losses before the day
- = population at start of day
-
- Losses recorded ON the day are intentionally excluded.
  \*/
  private calculatePopulationAtStartOfDay(
  initialCount: number,
  mortalityBeforeDay: number,
  cullsBeforeDay: number,
  ): number {
  return Math.max(
  0,
  initialCount -
  mortalityBeforeDay -
  cullsBeforeDay,
  );
  }

/\*\*

- Hen-day egg production rate.
-
- Example:
-
- 285 eggs / 1496 birds \* 100
- = 19.1%
  \*/
  private calculateProductionRate(
  eggsCollected: number,
  populationAtStartOfDay: number,
  ): number | null {
  if (
  populationAtStartOfDay <= 0
  ) {
  return null;
  }


    return this.round(
      (eggsCollected /
        populationAtStartOfDay) *
        100,
      1,
    );

}

// ═══════════════════════════════════════════════════════════════════════
// PRIVATE — NUMBERS
// ═══════════════════════════════════════════════════════════════════════

private percentOf(
part: number,
whole: number,
): number {
if (whole <= 0) {
return 0;
}

    return this.round(
      (part / whole) * 100,
      1,
    );

}

private round(
value: number,
decimals = 2,
): number {
const factor = 10 \*\* decimals;

    return Math.round(
      value * factor,
    ) / factor;

}

// ═══════════════════════════════════════════════════════════════════════
// PRIVATE — DATES
// ═══════════════════════════════════════════════════════════════════════

/\*\*

- TypeORM/Postgres may give us either a Date or a string depending on
- column type, driver configuration, query builder usage, etc.
-
- Keep date normalization at the analytics boundary so callers don't
- have to care about the underlying database representation.
  \*/
  private asDate(
  value: Date | string,
  ): Date {
  if (value instanceof Date) {
  return value;
  }


    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(
        `Invalid date value: ${value}`,
      );
    }

    return date;

}

/\*\*

- Returns YYYY-MM-DD without assuming the value is already a Date.
  \*/
  private toDateString(
  value: Date | string,
  ): string {
  if (typeof value === 'string') {
  return value.slice(0, 10);
  }


    return value.toISOString().slice(0, 10);

}

// ═══════════════════════════════════════════════════════════════════════
// PRIVATE — FORECAST
// ═══════════════════════════════════════════════════════════════════════

private forecastConfidence(
weighedRecordCount: number,
): ForecastConfidence {
if (weighedRecordCount >= 6) {
return 'strong';
}

    if (weighedRecordCount >= 3) {
      return 'moderate';
    }

    return 'low';

}
}
// farm members service
// farm-members/farm-members.service.ts
import {
BadRequestException,
ConflictException,
ForbiddenException,
Injectable,
NotFoundException,
Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, LessThanOrEqual, QueryRunner } from 'typeorm';
import { randomBytes, createHash } from 'crypto';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { FarmsService } from '../farms/farms.service';
import { FarmMemberRole, FarmMember } from './entities/farm-member.entity';
import {
FarmInvitation,
FarmInvitationStatus,
} from './entities/farm-invitation.entity';

export class AddFarmMemberDto {
phoneNumber!: string;
role!: FarmMemberRole;
assignedHouseIds?: string[];
}

export class UpdateFarmMemberDto {
role?: FarmMemberRole;
assignedHouseIds?: string[] | null;
isActive?: boolean;
}

export class CreateFarmInvitationDto {
phoneNumber!: string;
role!: FarmMemberRole;
assignedHouseIds?: string[];
notes?: string;
}

export class AcceptFarmInvitationDto {
token!: string;
phoneNumber!: string;
fullName?: string;
password?: string;
}

export class ResendFarmInvitationDto {
message?: string;
}

export class RevokeFarmInvitationDto {
reason?: string;
}

@Injectable()
export class FarmMembersService {
private readonly logger = new Logger(FarmMembersService.name);

constructor(
@InjectRepository(FarmMember)
private readonly memberRepo: Repository<FarmMember>,
@InjectRepository(FarmInvitation)
private readonly invitationRepo: Repository<FarmInvitation>,
private readonly farmsService: FarmsService,
private readonly usersService: UsersService,
) {}

/\*\*

- Add a member to a farm.
- Authorization: Controller uses @RequiredRoles(OWNER) guard
-
- Flow:
- 1.  Find or create user by phone number
- 2.  Check for duplicate membership
- 3.  Validate role-specific requirements
- 4.  Create farm member record
- 5.  Send invitation SMS (if new user)
      \*/
      async addMember(
      farmId: string,
      requestingUserId: string,
      dto: AddFarmMemberDto,
      ): Promise<FarmMember> {
      // Find or create user by phone number
      let user = await this.usersService.findByPhoneNumber(dto.phoneNumber);
      let isNewUser = false;


    if (!user) {
      user = await this.usersService.createFromPhone(dto.phoneNumber);
      isNewUser = true;
      this.logger.log(`Created new user account for ${dto.phoneNumber}`);
    }

    // Check for duplicate membership
    const existing = await this.memberRepo.findOne({
      where: { farmId, userId: user.id },
    });

    if (existing) {
      throw new ConflictException(
        `User ${dto.phoneNumber} is already a member of this farm`,
      );
    }

    // Validate role-specific requirements
    this.validateRoleRequirements(dto.role, dto.assignedHouseIds);

    // Create the farm member record
    const member = this.memberRepo.create({
      farmId,
      userId: user.id,
      role: dto.role,
      assignedHouseIds:
        dto.role === FarmMemberRole.WORKER ? dto.assignedHouseIds : null,
      joinedAt: new Date(),
      isActive: true,
      createdBy: requestingUserId,
    });

    const savedMember = await this.memberRepo.save(member);

    // TODO: Send SMS invitation for new users
    if (isNewUser) {
      await this.sendInvitationSMS(dto.phoneNumber, farmId);
    }

    this.logger.log(
      `User ${user.id} added as ${dto.role} to farm ${farmId} by ${requestingUserId}`,
    );

    return savedMember;

}
// farm-members/farm-members.service.ts

/\*\*

- Add owner as a farm member (special case - no phone number needed)
- Called automatically when a farm is created
  \*/
  // farm-members.service.ts
  async addOwnerAsMember(
  farmId: string,
  ownerId: string,
  queryRunner: QueryRunner, // ← receive it
  ): Promise<FarmMember> {
  const existing = await queryRunner.manager.findOne(FarmMember, {
  where: { farmId, userId: ownerId },
  });

if (existing) {
if (!existing.isActive) {
existing.isActive = true;
existing.role = FarmMemberRole.OWNER;
existing.updatedAt = new Date();
return queryRunner.manager.save(existing);
}
return existing;
}

const member = queryRunner.manager.create(FarmMember, {
farmId,
userId: ownerId,
role: FarmMemberRole.OWNER,
assignedHouseIds: null,
joinedAt: new Date(),
isActive: true,
createdBy: ownerId,
});

const savedMember = await queryRunner.manager.save(member);
this.logger.log(`Owner ${ownerId} added as member to farm ${farmId}`);
return savedMember;
}

async createInvitation(
farmId: string,
inviterId: string,
dto: CreateFarmInvitationDto,
): Promise<FarmInvitation> {
const targetPhoneNumber = this.normalizePhoneNumber(dto.phoneNumber);
const farm = await this.farmsService.findOne(farmId, inviterId);
console.log('Farm found for invitation:', farm);

    if (farm.ownerId !== inviterId) {
      throw new ForbiddenException('Only farm owners may invite members');
    }

    this.validateRoleRequirements(dto.role, dto.assignedHouseIds);

    const existingPending = await this.invitationRepo.findOne({
      where: {
        farmId,
        targetPhoneNumber,
        status: FarmInvitationStatus.PENDING,
      },
    });

    if (existingPending) {
      throw new ConflictException(
        `An invitation is already pending for ${targetPhoneNumber}`,
      );
    }

    const targetUser =
      await this.usersService.findByPhoneNumber(targetPhoneNumber);

    if (targetUser) {
      const existingMember = await this.memberRepo.findOne({
        where: { farmId, userId: targetUser.id, isActive: true },
      });

      if (existingMember) {
        throw new ConflictException(
          `User ${targetPhoneNumber} is already an active member of this farm`,
        );
      }
    }

    const token = this.generateInvitationToken();
    const tokenHash = this.hashToken(token);
    const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000);

    const invitation = this.invitationRepo.create({
      farmId,
      invitedById: inviterId,
      targetPhoneNumber,
      targetUserId: targetUser?.id ?? null,
      role: dto.role,
      assignedHouseIds:
        dto.role === FarmMemberRole.WORKER ? dto.assignedHouseIds : null,
      status: FarmInvitationStatus.PENDING,
      tokenHash,
      expiresAt,
      sentAt: null,
      acceptedAt: null,
      revokedAt: null,
      notes: dto.notes ?? null,
      resendCount: 0,
      failedAcceptanceAttempts: 0,
    });

    const savedInvitation = await this.invitationRepo.save(invitation);

    await this.sendInvitationSMS(targetPhoneNumber, farmId, token);
    savedInvitation.sentAt = new Date();
    await this.invitationRepo.save(savedInvitation);

    this.logger.log(
      `Invitation ${savedInvitation.id} created for ${targetPhoneNumber} on farm ${farmId} by ${inviterId}`,
    );

    return savedInvitation;

}

async getInvitations(
farmId: string,
requestingUserId: string,
): Promise<FarmInvitation[]> {
const farm = await this.farmsService.findOne(farmId, requestingUserId);
if (farm.ownerId !== requestingUserId) {
throw new ForbiddenException('Only farm owners may view invitations');
}

    return this.invitationRepo.find({
      where: { farmId },
      order: { createdAt: 'DESC' },
    });

}

async getInvitation(
farmId: string,
invitationId: string,
requestingUserId: string,
): Promise<FarmInvitation> {
const invitation = await this.invitationRepo.findOne({
where: { id: invitationId, farmId },
});

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    const farm = await this.farmsService.findOne(farmId, requestingUserId);
    if (farm.ownerId !== requestingUserId) {
      throw new ForbiddenException('Only farm owners may view invitations');
    }

    return invitation;

}

async acceptInvitation(
token: string,
phoneNumber: string,
dto: AcceptFarmInvitationDto,
currentUserId?: string,
): Promise<FarmMember> {
const targetPhoneNumber = this.normalizePhoneNumber(phoneNumber);
const tokenHash = this.hashToken(token);

    const invitation = await this.invitationRepo.findOne({
      where: {
        targetPhoneNumber,
        status: FarmInvitationStatus.PENDING,
        tokenHash,
      },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found or invalid');
    }

    if (invitation.expiresAt.getTime() <= Date.now()) {
      invitation.status = FarmInvitationStatus.EXPIRED;
      await this.invitationRepo.save(invitation);
      throw new BadRequestException('Invitation has expired');
    }

    let user: User;
    if (invitation.targetUserId) {
      if (currentUserId && currentUserId !== invitation.targetUserId) {
        throw new ForbiddenException(
          'Authenticated user does not match invited account',
        );
      }
      user = await this.usersService.getById(invitation.targetUserId);
    } else if (currentUserId) {
      user = await this.usersService.getById(currentUserId);
      if (user.phoneNumber !== targetPhoneNumber) {
        throw new ForbiddenException(
          'Authenticated user phone does not match invitation phone',
        );
      }
    } else {
      user = await this.usersService.createFromPhone(
        targetPhoneNumber,
        dto.fullName,
      );
    }

    const existingMembership = await this.memberRepo.findOne({
      where: { farmId: invitation.farmId, userId: user.id, isActive: true },
    });

    if (existingMembership) {
      throw new ConflictException('User already belongs to this farm');
    }

    const member = this.memberRepo.create({
      farmId: invitation.farmId,
      userId: user.id,
      role: invitation.role,
      assignedHouseIds: invitation.assignedHouseIds,
      joinedAt: new Date(),
      isActive: true,
      createdBy: invitation.invitedById,
    });

    const savedMember = await this.memberRepo.save(member);

    invitation.status = FarmInvitationStatus.ACCEPTED;
    invitation.acceptedAt = new Date();
    await this.invitationRepo.save(invitation);

    if (!user.isPhoneVerified) {
      await this.usersService.markPhoneVerified(user.id);
    }

    this.logger.log(
      `Invitation ${invitation.id} accepted by ${user.id}; membership created ${savedMember.id}`,
    );

    return savedMember;

}

async resendInvitation(
farmId: string,
invitationId: string,
requesterId: string,
dto: ResendFarmInvitationDto,
): Promise<FarmInvitation> {
const invitation = await this.invitationRepo.findOne({
where: { id: invitationId, farmId },
});

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    if (invitation.status !== FarmInvitationStatus.PENDING) {
      throw new BadRequestException('Only pending invitations can be resent');
    }

    const farm = await this.farmsService.findOne(farmId, requesterId);
    if (farm.ownerId !== requesterId) {
      throw new ForbiddenException(
        'Only the farm owner may resend invitations',
      );
    }

    if (invitation.expiresAt.getTime() <= Date.now()) {
      invitation.status = FarmInvitationStatus.EXPIRED;
      await this.invitationRepo.save(invitation);
      throw new BadRequestException('Invitation has expired');
    }

    if (invitation.resendCount >= 3) {
      throw new BadRequestException('Invitation resend limit exceeded');
    }

    const token = this.generateInvitationToken();
    invitation.tokenHash = this.hashToken(token);
    invitation.resendCount += 1;
    invitation.sentAt = new Date();
    await this.invitationRepo.save(invitation);

    await this.sendInvitationSMS(
      invitation.targetPhoneNumber,
      farmId,
      token,
      dto.message,
      true,
    );

    this.logger.log(`Invitation ${invitation.id} resent by ${requesterId}`);

    return invitation;

}

async revokeInvitation(
farmId: string,
invitationId: string,
requesterId: string,
dto: RevokeFarmInvitationDto,
): Promise<FarmInvitation> {
const invitation = await this.invitationRepo.findOne({
where: { id: invitationId, farmId },
});

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    if (invitation.status !== FarmInvitationStatus.PENDING) {
      throw new BadRequestException('Only pending invitations can be revoked');
    }

    const farm = await this.farmsService.findOne(farmId, requesterId);
    if (farm.ownerId !== requesterId) {
      throw new ForbiddenException(
        'Only the farm owner may revoke invitations',
      );
    }

    invitation.status = FarmInvitationStatus.REVOKED;
    invitation.revokedAt = new Date();
    invitation.notes = dto.reason ?? invitation.notes;

    const saved = await this.invitationRepo.save(invitation);
    this.logger.log(`Invitation ${invitation.id} revoked by ${requesterId}`);
    return saved;

}

async expireInvitations(): Promise<void> {
const now = new Date();
const expired = await this.invitationRepo.find({
where: {
status: FarmInvitationStatus.PENDING,
expiresAt: LessThanOrEqual(now),
},
});

    for (const invitation of expired) {
      invitation.status = FarmInvitationStatus.EXPIRED;
      await this.invitationRepo.save(invitation);
      this.logger.log(`Invitation ${invitation.id} expired`);
    }

}

private normalizePhoneNumber(phoneNumber: string): string {
const parsed = parsePhoneNumberFromString(phoneNumber);
if (!parsed || !parsed.isValid()) {
throw new BadRequestException('Invalid phone number');
}

    return parsed.number;

}

private generateInvitationToken(): string {
return randomBytes(32).toString('hex');
}

private hashToken(token: string): string {
return createHash('sha256').update(token).digest('hex');
}

private async sendInvitationSMS(
phoneNumber: string,
farmId: string,
token?: string,
message?: string,
isResend = false,
): Promise<void> {
const inviteMessage =
message ||
`You have been invited to join a farm on Agrosense.${token ? ` Use this code to accept: ${token}` : ''}`;

    this.logger.log(
      `${isResend ? 'Resend' : 'Send'} SMS to ${phoneNumber}: ${inviteMessage}`,
    );
    // TODO: replace with real SMS provider integration.

}

/\*\*

- Get all active members of a farm.
- Authorization: Controller uses @RequiredRoles(OWNER) guard
  \*/
  async getMembers(
  farmId: string,
  requestingUserId: string,
  ): Promise<FarmMember[]> {
  this.logger.debug(
  `Owner ${requestingUserId} viewed members of farm ${farmId}`,
  );


    return this.memberRepo.find({
      where: { farmId, isActive: true },
      relations: ['user'],
      order: { joinedAt: 'DESC' },
    });

}

/\*\*

- Get a specific member by ID.
- Authorization: Owner OR the member themselves can view
  \*/
  async getMember(
  memberId: string,
  requestingUserId: string,
  ): Promise<FarmMember> {
  const member = await this.memberRepo.findOne({
  where: { id: memberId },
  relations: ['user', 'farm'],
  });


    if (!member) {
      throw new NotFoundException('Member not found');
    }

    // Check permission: owner of the farm OR the member themselves
    const isOwner = member.farm.ownerId === requestingUserId;
    const isSelf = member.userId === requestingUserId;

    if (!isOwner && !isSelf) {
      throw new ForbiddenException(
        'You do not have permission to view this member',
      );
    }

    return member;

}

/\*\*

- Update a member's role or permissions.
- Authorization: Controller uses @RequiredRoles(OWNER) guard
  \*/
  async updateMember(
  memberId: string,
  requestingUserId: string,
  dto: UpdateFarmMemberDto,
  ): Promise<FarmMember> {
  const member = await this.memberRepo.findOne({
  where: { id: memberId },
  relations: ['farm'],
  });


    if (!member) {
      throw new NotFoundException('Member not found');
    }

    // Prevent removing yourself as owner
    if (
      member.userId === requestingUserId &&
      dto.role &&
      dto.role !== FarmMemberRole.OWNER
    ) {
      throw new BadRequestException('Cannot remove yourself as farm owner');
    }

    // Validate role-specific requirements for the new role
    const newRole = dto.role || member.role;
    const newHouseIds =
      dto.assignedHouseIds !== undefined
        ? dto.assignedHouseIds
        : member.assignedHouseIds;
    this.validateRoleRequirements(newRole, newHouseIds || undefined);

    // Managers cannot have assigned houses
    if (newRole === FarmMemberRole.MANAGER) {
      dto.assignedHouseIds = null;
    }

    // Apply updates
    Object.assign(member, {
      ...dto,
      updatedBy: requestingUserId,
      updatedAt: new Date(),
    });

    const savedMember = await this.memberRepo.save(member);

    this.logger.log(`Member ${memberId} updated by ${requestingUserId}`);

    return savedMember;

}

/\*\*

- Remove a member from a farm (soft delete).
- Authorization: Controller uses @RequiredRoles(OWNER) guard
  \*/
  async removeMember(
  memberId: string,
  requestingUserId: string,
  ): Promise<void> {
  const member = await this.memberRepo.findOne({
  where: { id: memberId },
  relations: ['farm'],
  });


    if (!member) {
      throw new NotFoundException('Member not found');
    }

    // Prevent removing yourself
    if (member.userId === requestingUserId) {
      throw new BadRequestException('Cannot remove yourself from the farm');
    }

    member.isActive = false;
    member.updatedBy = requestingUserId;
    member.updatedAt = new Date();
    member.removedAt = new Date();

    await this.memberRepo.save(member);

    this.logger.log(
      `Member ${memberId} removed from farm by ${requestingUserId}`,
    );

}

/\*\*

- Verify access for a user to a specific farm.
- Used by FarmAccessGuard and FarmRoleGuard.
- Returns the member record if authorized, throws ForbiddenException otherwise.
  \*/
  async verifyAccess(
  userId: string,
  farmId: string,
  requiredRole?: FarmMemberRole | FarmMemberRole[],
  ): Promise<FarmMember> {
  const member = await this.memberRepo.findOne({
  where: { userId, farmId, isActive: true },
  relations: ['farm'],
  });


    if (!member) {
      this.logger.warn(
        `Access denied: User ${userId} not a member of farm ${farmId}`,
      );
      throw new ForbiddenException(`Access denied to farm ${farmId}`);
    }

    // Farm owner can do ANYTHING (overrides any role checks)
    if (member.farm.ownerId === userId) {
      return member;
    }

    // Check required role if specified
    if (requiredRole) {
      const allowedRoles = Array.isArray(requiredRole)
        ? requiredRole
        : [requiredRole];
      if (!allowedRoles.includes(member.role)) {
        throw new ForbiddenException(
          `This action requires ${allowedRoles.join(' or ')} role. Your role: ${member.role}`,
        );
      }
    }

    return member;

}

/\*\*

- Get all farms a user belongs to (active memberships only).
  \*/
  async getUserFarms(userId: string): Promise<(FarmMember & { farm: any })[]> {
  return this.memberRepo.find({
  where: { userId, isActive: true },
  relations: ['farm'],
  order: { joinedAt: 'DESC' },
  });
  }

/\*\*

- Get farms where user is a manager or owner.
- Used for manager dashboard and reporting access.
  \*/
  async getUserManagerFarms(userId: string): Promise<any[]> {
  const members = await this.memberRepo.find({
  where: {
  userId,
  isActive: true,
  role: FarmMemberRole.MANAGER,
  },
  relations: ['farm'],
  });


    // Also add farms where user is owner
    const ownedFarms = await this.farmsService.findAllByOwner(userId);

    // Combine and deduplicate by farm ID
    const farmMap = new Map();

    members.forEach((member) => {
      farmMap.set(member.farm.id, member.farm);
    });

    ownedFarms.forEach((farm) => {
      farmMap.set(farm.id, farm);
    });

    return Array.from(farmMap.values());

}

/\*\*

- Get all accessible farms for a user (owner, manager, or worker).
- Returns farms with role information attached for dashboard context.
-
- This is the primary method for retrieving the current user's farm access,
- centralizing membership-based farm access logic.
-
- Flow: authenticated user → active memberships → associated farms → role/context
-
- @param userId - The authenticated user's ID
- @returns Array of farms with role information, ordered by join date (newest first)
  \*/
  async findAccessibleFarms(userId: string): Promise<any[]> {
  const memberships = await this.memberRepo.find({
  where: { userId, isActive: true },
  relations: ['farm'],
  order: { joinedAt: 'DESC' },
  });


    return memberships

}

/\*\*

- Check if a user has a specific role at a farm (without throwing).
- Returns boolean - useful for conditional logic.
  \*/
  async hasRole(
  userId: string,
  farmId: string,
  role: FarmMemberRole | FarmMemberRole[],
  ): Promise<boolean> {
  try {
  await this.verifyAccess(userId, farmId, role);
  return true;
  } catch {
  return false;
  }
  }

/\*\*

- Get member by user ID and farm ID (if exists).
- Returns null if not found (no exception).
  \*/
  async findMember(userId: string, farmId: string): Promise<FarmMember | null> {
  return this.memberRepo.findOne({
  where: { userId, farmId, isActive: true },
  relations: ['user', 'farm'],
  });
  }

/\*\*

- Get all workers assigned to a specific house.
- Used for worker assignment validation.
  \*/
  async getWorkersByHouse(
  farmId: string,
  houseId: string,
  ): Promise<FarmMember[]> {
  const members = await this.memberRepo.find({
  where: { farmId, role: FarmMemberRole.WORKER, isActive: true },
  relations: ['user'],
  });


    return members.filter((member) =>
      member.assignedHouseIds?.includes(houseId),
    );

}

/\*\*

- Get workers assigned to multiple houses (bulk query).
  \*/
  async getWorkersByHouses(
  farmId: string,
  houseIds: string[],
  ): Promise<Map<string, FarmMember[]>> {
  const members = await this.memberRepo.find({
  where: { farmId, role: FarmMemberRole.WORKER, isActive: true },
  relations: ['user'],
  });


    const result = new Map<string, FarmMember[]>();

    houseIds.forEach((houseId) => {
      result.set(
        houseId,
        members.filter((member) => member.assignedHouseIds?.includes(houseId)),
      );
    });

    return result;

}

/\*\*

- Get a summary of farm members by role.
- Useful for dashboard stats.
  \*/
  async getMemberSummary(farmId: string): Promise<{
  total: number;
  byRole: Record<FarmMemberRole, number>;
  recentlyJoined: FarmMember[];
  }> {
  const members = await this.memberRepo.find({
  where: { farmId, isActive: true },
  relations: ['user'],
  });


    const byRole: Record<FarmMemberRole, number> = {
      [FarmMemberRole.OWNER]: 0,
      [FarmMemberRole.MANAGER]: 0,
      [FarmMemberRole.WORKER]: 0,
    };

    members.forEach((member) => {
      byRole[member.role]++;
    });

    // Get 5 most recent members
    const recentlyJoined = [...members]
      .sort(
        (a, b) => (b.joinedAt?.getTime() ?? 0) - (a.joinedAt?.getTime() ?? 0),
      )
      .slice(0, 5);

    return {
      total: members.length,
      byRole,
      recentlyJoined,
    };

}

/\*\*

- Transfer farm ownership to another user.
- Special operation: Changes the farm owner and updates member roles.
  \*/
  async transferOwnership(
  farmId: string,
  currentOwnerId: string,
  newOwnerPhoneNumber: string,
  ): Promise<{ farm: any; newOwner: FarmMember; oldOwner: FarmMember }> {
  // Verify current owner is requesting
  const farm = await this.farmsService.findOne(farmId, currentOwnerId);
  if (farm.ownerId !== currentOwnerId) {
  throw new ForbiddenException(
  'Only the current farm owner can transfer ownership',
  );
  }


    // Find or create the new owner
    let newOwnerUser =
      await this.usersService.findByPhoneNumber(newOwnerPhoneNumber);
    let isNewUser = false;

    if (!newOwnerUser) {
      newOwnerUser =
        await this.usersService.createFromPhone(newOwnerPhoneNumber);
      isNewUser = true;
    }

    // Find or create the new owner's membership
    let newOwnerMember = await this.memberRepo.findOne({
      where: { farmId, userId: newOwnerUser.id },
    });

    if (!newOwnerMember) {
      newOwnerMember = this.memberRepo.create({
        farmId,
        userId: newOwnerUser.id,
        role: FarmMemberRole.OWNER,
        joinedAt: new Date(),
        isActive: true,
        createdBy: currentOwnerId,
      });
    } else {
      newOwnerMember.role = FarmMemberRole.OWNER;
      newOwnerMember.updatedBy = currentOwnerId;
      newOwnerMember.updatedAt = new Date();
    }

    // Update current owner to manager
    const currentOwnerMember = await this.memberRepo.findOne({
      where: { farmId, userId: currentOwnerId },
    });

    if (currentOwnerMember) {
      currentOwnerMember.role = FarmMemberRole.MANAGER;
      currentOwnerMember.updatedBy = currentOwnerId;
      currentOwnerMember.updatedAt = new Date();
      await this.memberRepo.save(currentOwnerMember);
    }

    // Update farm owner
    const updatedFarm = await this.farmsService.transferOwnership(
      farmId,
      currentOwnerId,
      newOwnerUser.id,
    );

    // Save new owner member
    const savedNewOwner = await this.memberRepo.save(newOwnerMember);

    this.logger.log(
      `Farm ${farmId} ownership transferred from ${currentOwnerId} to ${newOwnerUser.id}`,
    );

    // TODO: Send notification SMS to new owner
    if (isNewUser) {
      await this.sendInvitationSMS(newOwnerPhoneNumber, farmId);
    }

    return {
      farm: updatedFarm,
      newOwner: savedNewOwner,
      oldOwner: currentOwnerMember!,
    };

}

/\*\*

- Get member count by role for multiple farms (batch query).
- Useful for dashboard overview.
  \*/
  async getMemberCountsByFarm(
  farmIds: string[],
  ): Promise<Map<string, Record<FarmMemberRole, number>>> {
  const members = await this.memberRepo.find({
  where: { farmId: In(farmIds), isActive: true },
  });


    const result = new Map<string, Record<FarmMemberRole, number>>();

    farmIds.forEach((farmId) => {
      const farmMembers = members.filter((m) => m.farmId === farmId);
      const counts: Record<FarmMemberRole, number> = {
        [FarmMemberRole.OWNER]: 0,
        [FarmMemberRole.MANAGER]: 0,
        [FarmMemberRole.WORKER]: 0,
      };

      farmMembers.forEach((m) => {
        counts[m.role]++;
      });

      result.set(farmId, counts);
    });

    return result;

}

/\*\*

- Validate role-specific requirements.
- Private helper method.
  \*/
  private validateRoleRequirements(
  role: FarmMemberRole,
  assignedHouseIds?: string[],
  ): void {
  if (role === FarmMemberRole.WORKER) {
  if (!assignedHouseIds || assignedHouseIds.length === 0) {
  throw new BadRequestException(
  'Workers must be assigned to at least one house/pen',
  );
  }
  }


    if (role === FarmMemberRole.MANAGER && assignedHouseIds?.length) {
      throw new BadRequestException(
        'Managers have access to all houses - do not assign specific houses',
      );
    }

}
}
// farm service
import {
ConflictException,
ForbiddenException,
forwardRef,
Inject,
Injectable,
NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UsersService } from '../users/users.service';
import { FarmMembersService } from '../farm-members/farm-members.service';
import { PostgresErrorCode } from '../database/postgresErrorCodes.enum';

import { CreateFarmDto, UpdateFarmDto } from './dto/create-farm.dto';
import { Farm } from './entities/farm.entity';

@Injectable()
export class FarmsService {
constructor(
@InjectRepository(Farm)
private readonly farmRepository: Repository<Farm>,

    private readonly usersService: UsersService,

    @Inject(forwardRef(() => FarmMembersService))
    private readonly farmMembersService: FarmMembersService,

) {}

// ─────────────────────────────────────────────────────────────────────────
// CREATE
// ─────────────────────────────────────────────────────────────────────────

async create(ownerId: string, dto: CreateFarmDto): Promise<Farm> {
const queryRunner =
this.farmRepository.manager.connection.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const owner = await this.usersService.getById(ownerId);

      const farm = queryRunner.manager.create(Farm, {
        name: dto.name,
        description: dto.description ?? null,

        areaHectares: dto.areaHectares ?? null,

        country: dto.country,
        region: dto.region,
        subRegion: dto.subRegion ?? null,

        timezone: dto.timezone ?? 'Africa/Nairobi',

        ownerId: owner.id,

        geoPoint: dto.location
          ? {
              type: 'Point',
              coordinates: [dto.location.longitude, dto.location.latitude],
            }
          : null,

        boundary: dto.boundary ?? null,
      });

      const savedFarm = await queryRunner.manager.save(Farm, farm);

      /*
       * Farm creation and owner membership must succeed together.
       */
      await this.farmMembersService.addOwnerAsMember(
        savedFarm.id,
        ownerId,
        queryRunner,
      );

      await queryRunner.commitTransaction();

      return savedFarm;
    } catch (err: any) {
      await queryRunner.rollbackTransaction();

      if (err?.code === PostgresErrorCode.UniqueViolation) {
        throw new ConflictException(
          'You already have a farm with this name. Please choose a different name.',
        );
      }

      throw err;
    } finally {
      await queryRunner.release();
    }

}

// ─────────────────────────────────────────────────────────────────────────
// READ
// ─────────────────────────────────────────────────────────────────────────

async findAllByOwner(ownerId: string): Promise<Farm[]> {
return this.farmRepository.find({
where: {
ownerId,
},
order: {
createdAt: 'DESC',
},
});
}

async findOne(id: string, ownerId: string): Promise<Farm> {
const farm = await this.farmRepository.findOne({
where: {
id,
},
});

    if (!farm) {
      throw new NotFoundException(`Farm ${id} not found`);
    }

    if (farm.ownerId !== ownerId) {
      throw new ForbiddenException('You do not have access to this farm');
    }

    return farm;

}

async findOneById(id: string): Promise<Farm> {
const farm = await this.farmRepository.findOne({
where: {
id,
},
});

    if (!farm) {
      throw new NotFoundException(`Farm ${id} not found`);
    }

    return farm;

}

// ─────────────────────────────────────────────────────────────────────────
// UPDATE
// ─────────────────────────────────────────────────────────────────────────

async update(id: string, ownerId: string, dto: UpdateFarmDto): Promise<Farm> {
const farm = await this.findOne(id, ownerId);

    const { location, boundary, ...farmData } = dto;

    Object.assign(farm, farmData);

    if (location) {
      farm.geoPoint = {
        type: 'Point',
        coordinates: [location.longitude, location.latitude],
      };
    }

    if (boundary !== undefined) {
      farm.boundary = {
        type: 'Polygon',
        coordinates: boundary.coordinates,
      };
    }

    return this.farmRepository.save(farm);

}

// ─────────────────────────────────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────────────────────────────────

async remove(id: string, ownerId: string): Promise<void> {
const farm = await this.findOne(id, ownerId);

    await this.farmRepository.remove(farm);

}

// ─────────────────────────────────────────────────────────────────────────
// OWNERSHIP
// ─────────────────────────────────────────────────────────────────────────

async transferOwnership(
id: string,
currentOwnerId: string,
newOwnerId: string,
): Promise<Farm> {
const farm = await this.findOne(id, currentOwnerId);

    /*
     * Don't allow transferring to a non-existent user.
     */
    await this.usersService.getById(newOwnerId);

    farm.ownerId = newOwnerId;

    return this.farmRepository.save(farm);

}

// ─────────────────────────────────────────────────────────────────────────
// GEOLOCATION
// ─────────────────────────────────────────────────────────────────────────

async findNearbyFarms(
longitude: number,
latitude: number,
radiusKm: number,
): Promise<Farm[]> {
return this.farmRepository
.createQueryBuilder('farm')
.where(
`ST_DWithin( 
          farm."geoPoint"::geography, 
          ST_SetSRID( 
            ST_MakePoint(:longitude, :latitude), 
            4326 
          )::geography, 
          :radius 
        )`,
{
longitude,
latitude,
radius: radiusKm \* 1000,
},
)
.getMany();
}
}
// poultry house
import {
BadRequestException,
ConflictException,
ForbiddenException,
Injectable,
NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';
import { PoultryHouse } from './entities/poultry-house.entity';
import { DEFAULT_MINIMUM_REST_DAYS, HouseStatus } from './enums';
import {
CreatePoultryHouseDto,
UpdateHouseStatusDto,
UpdatePoultryHouseDto,
} from './dto/poultry-house.dto';

@Injectable()
export class PoultryHousesService {
constructor(
@InjectRepository(PoultryHouse)
private readonly houseRepo: Repository<PoultryHouse>,
) {}

// ═══════════════════════════════════════════════════════════════════════
// FARMER-FACING CRUD
// ═══════════════════════════════════════════════════════════════════════

async createHouse(
farmId: string,
dto: CreatePoultryHouseDto,
): Promise<PoultryHouse> {
const house = this.houseRepo.create({
...dto,
farmId,
minimumRestDays: dto.minimumRestDays ?? DEFAULT_MINIMUM_REST_DAYS,
status: HouseStatus.AVAILABLE,
totalFlocksHosted: 0,
});
return this.houseRepo.save(house);
}

async getHouses(
farmId: string,
status?: HouseStatus,
): Promise<PoultryHouse[]> {
return this.houseRepo.find({
where: { farmId, ...(status ? { status } : {}) },
order: { name: 'ASC' },
});
}

async getHouse(houseId: string, farmId?: string): Promise<PoultryHouse> {
const house = await this.houseRepo.findOne({ where: { id: houseId } });
if (!house) {
throw new NotFoundException(`Poultry house ${houseId} not found`);
}
if (farmId && house.farmId !== farmId) {
throw new ForbiddenException(
'This house does not belong to the specified farm',
);
}
return house;
}

async updateHouse(
houseId: string,
farmId: string,
dto: UpdatePoultryHouseDto,
): Promise<PoultryHouse> {
const house = await this.getHouse(houseId, farmId);

    // Shrinking design capacity mid-batch is how you end up with more birds
    // than the house can actually hold — block it while occupied.
    if (
      dto.capacity !== undefined &&
      dto.capacity < house.capacity &&
      house.status === HouseStatus.OCCUPIED
    ) {
      throw new BadRequestException(
        'Cannot reduce capacity while this house holds an active flock',
      );
    }

    Object.assign(house, dto);
    return this.houseRepo.save(house);

}

/\*\*

- The only manual status transitions a farmer makes: putting a house into
- or out of maintenance, or retiring it. Occupancy itself is never set
- here — see markOccupied/markVacated below.
  \*/
  async updateStatus(
  houseId: string,
  farmId: string,
  dto: UpdateHouseStatusDto,
  ): Promise<PoultryHouse> {
  const house = await this.getHouse(houseId, farmId);


    if (house.status === HouseStatus.OCCUPIED) {
      throw new ConflictException(
        `House "${house.name}" currently holds an active flock — close the flock before changing its status`,
      );
    }

    house.status = dto.status as unknown as HouseStatus;
    house.statusReason = dto.reason ?? null;
    return this.houseRepo.save(house);

}

/\*\*

- A house that has ever hosted a flock carries production history that
- other records point back to — deleting it would silently orphan or
- cascade-delete that history. Only a house that was created by mistake
- and never used can actually be removed; anything else gets decommissioned
- through updateStatus() instead, which keeps the record but takes it out
- of rotation.
  \*/
  async deleteHouse(houseId: string, farmId: string): Promise<void> {
  const house = await this.getHouse(houseId, farmId);


    if (house.totalFlocksHosted > 0) {
      throw new ConflictException(
        `House "${house.name}" has hosted ${house.totalFlocksHosted} flock(s) and can't be deleted — ` +
          `use the decommission status instead to preserve its production history`,
      );
    }

    await this.houseRepo.remove(house);

}
async getHousesForFarms(farmIds: string[]): Promise<PoultryHouse[]> {
if (!farmIds.length) return [];
return await this.houseRepo.find({
where: { farmId: In(farmIds) },
order: { name: 'ASC' },
});
}

// ═══════════════════════════════════════════════════════════════════════
// INTEGRATION POINTS FOR FlockModule
// These are the only two places house occupancy changes. FlockService
// calls assertAvailableForPlacement() before creating a flock, then
// markOccupied() right after; and markVacated() when a flock closes.
// ═══════════════════════════════════════════════════════════════════════

/\*\*

- Enforces every rule about whether a flock can actually go into this
- house right now: not decommissioned, not under repair, not already
- holding a flock, and — critically — not still inside its post-flock
- biosecurity rest period. Throws with a clear reason if any rule fails;
- returns the house if placement is safe.
  \*/
  async assertAvailableForPlacement(houseId: string): Promise<PoultryHouse> {
  const house = await this.getHouse(houseId);


    if (house.status === HouseStatus.DECOMMISSIONED) {
      throw new BadRequestException(
        `House "${house.name}" is decommissioned and can't receive flocks`,
      );
    }
    if (house.status === HouseStatus.MAINTENANCE) {
      throw new BadRequestException(
        `House "${house.name}" is under maintenance`,
      );
    }
    if (house.status === HouseStatus.OCCUPIED) {
      throw new ConflictException(
        `House "${house.name}" already holds an active flock`,
      );
    }
    if (!house.isRestComplete) {
      throw new ConflictException(
        `House "${house.name}" is still resting — ${house.daysRemainingInRest} day(s) left ` +
          `of its ${house.minimumRestDays}-day biosecurity downtime before it's safe to restock`,
      );
    }

    return house;

}

/\*_ Called immediately after FlockService creates a flock in this house _/
async markOccupied(
houseId: string,
flockId: string,
manager?: EntityManager,
): Promise<void> {
const repo = manager ? manager.getRepository(PoultryHouse) : this.houseRepo;

    const house = await repo.findOne({
      where: { id: houseId },
    });

    if (!house) {
      throw new NotFoundException(`Poultry house ${houseId} not found`);
    }

    house.status = HouseStatus.OCCUPIED;
    house.currentFlockId = flockId;
    house.totalFlocksHosted += 1;

    await repo.save(house);

}

/\*_ Called when FlockService closes a flock — starts the rest-period clock _/
async markVacated(houseId: string, manager?: EntityManager): Promise<void> {
const repo = manager ? manager.getRepository(PoultryHouse) : this.houseRepo;

    const house = await repo.findOne({
      where: { id: houseId },
    });

    if (!house) {
      throw new NotFoundException(`Poultry house ${houseId} not found`);
    }

    house.status = HouseStatus.AVAILABLE;
    house.currentFlockId = null;
    house.lastDepopulatedAt = new Date();

    await repo.save(house);

}
}
