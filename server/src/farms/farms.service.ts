// farms/farms.service.ts

import {
  ConflictException,
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';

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

    private readonly dataSource: DataSource,
  ) {}

  // ─────────────────────────────────────────────────────────────────────────
  // CREATE
  // ─────────────────────────────────────────────────────────────────────────

  async create(ownerId: string, dto: CreateFarmDto): Promise<Farm> {
    const owner = await this.usersService.getById(ownerId);

    try {
      return await this.dataSource.transaction(async (manager) => {
        const farm = manager.create(Farm, {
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

        const savedFarm = await manager.save(Farm, farm);

        // Owner membership must be part of the same transaction —
        // a farm with no owner is broken.
        await this.farmMembersService.addOwnerAsMember(
          savedFarm.id,
          ownerId,
          manager,
        );

        return savedFarm;
      });
    } catch (err: any) {
      if (err?.code === PostgresErrorCode.UniqueViolation) {
        throw new ConflictException(
          'You already have a farm with this name. Please choose a different name.',
        );
      }
      throw err;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // READ — permission-checked
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Load a farm, verifying the caller has active membership on it.
   * ANY active member (owner, manager, worker) can load a farm.
   * Role-specific checks are the caller's responsibility.
   */
  async findOne(id: string, userId: string): Promise<Farm> {
    const farm = await this.farmRepository.findOne({ where: { id } });

    if (!farm) {
      throw new NotFoundException(`Farm ${id} not found`);
    }

    await this.farmMembersService.verifyAccess(userId, id);

    return farm;
  }

  /**
   * Load a farm with NO permission check.
   *
   * INTERNAL USE ONLY. Do not call this from a controller. If you need a
   * farm from a request handler, use `findOne(id, userId)` instead.
   */
  async findOneByIdInternal(id: string): Promise<Farm> {
    const farm = await this.farmRepository.findOne({ where: { id } });

    if (!farm) {
      throw new NotFoundException(`Farm ${id} not found`);
    }

    return farm;
  }

  /**
   * Backward-compatible alias for older callers that expect a "find all farms
   * owned by this user" method.
   *
   * New code should prefer `findOwnedByUser(ownerId)` where the intent is
   * explicit, but keeping this method avoids a breaking API change while the
   * rest of the server is still migrating.
   */
  async findAllByOwner(ownerId: string): Promise<Farm[]> {
    return this.findOwnedByUser(ownerId);
  }

  /**
   * Only farms the user owns. Used for "my owned farms" views.
   * If you want "all farms I can access," use
   * FarmMembersService.findAccessibleFarms(userId) instead.
   */
  async findOwnedByUser(ownerId: string): Promise<Farm[]> {
    return this.farmRepository.find({
      where: { ownerId },
      order: { createdAt: 'DESC' },
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // UPDATE — permission-checked (any member for notes; owner for structure)
  // ─────────────────────────────────────────────────────────────────────────

  async update(id: string, userId: string, dto: UpdateFarmDto): Promise<Farm> {
    const farm = await this.findOne(id, userId);

    // Only the owner can change farm structure. If managers should be
    // able to edit specific fields, gate them per-field here.
    const member = await this.farmMembersService.findMember(userId, id);
    if (!member || member.role !== 'owner') {
      throw new ForbiddenException(
        'Only the farm owner can update farm details',
      );
    }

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
  // DELETE — owner only
  // ─────────────────────────────────────────────────────────────────────────

  async remove(id: string, userId: string): Promise<void> {
    const farm = await this.farmRepository.findOne({ where: { id } });
    if (!farm) throw new NotFoundException(`Farm ${id} not found`);

    if (farm.ownerId !== userId) {
      throw new ForbiddenException('Only the farm owner can delete a farm');
    }

    await this.farmRepository.remove(farm);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // OWNERSHIP — used by FarmMembersService.transferOwnership inside its
  // own transaction. Never call directly from a controller.
  // ─────────────────────────────────────────────────────────────────────────

  async setOwner(
    farmId: string,
    newOwnerId: string,
    manager: EntityManager,
  ): Promise<void> {
    await manager.getRepository(Farm).update(farmId, {
      ownerId: newOwnerId,
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // GEOLOCATION
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Farms within radius that the user has access to.
   * Deliberately filters by membership — this should never return farms
   * the caller isn't a member of.
   */
  async findNearbyAccessibleFarms(
    userId: string,
    longitude: number,
    latitude: number,
    radiusKm: number,
  ): Promise<Farm[]> {
    return this.farmRepository
      .createQueryBuilder('farm')
      .where(
        `ST_DWithin(
          farm."geoPoint"::geography,
          ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)::geography,
          :radius
        )`,
        { longitude, latitude, radius: radiusKm * 1000 },
      )
      .andWhere(
        `EXISTS (
          SELECT 1 FROM farm_members fm
          WHERE fm."farmId" = farm.id
            AND fm."userId" = :userId
            AND fm."removedAt" IS NULL
        )`,
        { userId },
      )
      .getMany();
  }
}
