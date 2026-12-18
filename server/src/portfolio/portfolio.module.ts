// portfolio/portfolio.module.ts

import { Module } from '@nestjs/common';

import { FarmsModule } from '../farms/farms.module';
import { FarmMembersModule } from '../farm-members/farm-members.module';
import { PoultryHousesModule } from '../poultry-houses/poultry-houses.module';
import { FlockModule } from '../flock/flock.module';
import { FarmFlockPerformanceModule } from '../farm-flock-performance/farm-flock-performance.module';
import { FlockRecordsModule } from '../flock-records/flock-records.module';
import { FlockAnalyticsModule } from '../flock-analytics/flock-analytics.module';
import { FinanceModule } from '../finance/finance.module';
import { HealthModule } from '../health/health.module';
import { InventoryModule } from '../inventory/inventory.module';

import { PortfolioController } from './portfolio.controller';
import { PortfolioQueries } from './portfolio.queries';
import { PortfolioService } from './portfolio.service';
import { PortfolioAnalyticsService } from './portfolio.analytics.service';

@Module({
  imports: [
    FarmsModule,
    FarmMembersModule,
    PoultryHousesModule,
    FlockModule,
    FarmFlockPerformanceModule,
    FlockRecordsModule,
    FlockAnalyticsModule,
    FinanceModule,
    HealthModule,
    InventoryModule,
  ],
  controllers: [PortfolioController],
  providers: [PortfolioService, PortfolioQueries, PortfolioAnalyticsService],
})
export class PortfolioModule {}