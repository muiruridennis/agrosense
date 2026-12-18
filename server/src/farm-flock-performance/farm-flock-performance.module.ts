// src/farm-flock-performance/farm-flock-performance.module.ts

import { Module } from '@nestjs/common';

import { FlockModule } from '../flock/flock.module';
import { InsightModule } from '../insight/insight.module';

import { FarmFlockPerformanceService } from './farm-flock-performance.service';

@Module({
  imports: [FlockModule, InsightModule],

  providers: [FarmFlockPerformanceService],

  exports: [FarmFlockPerformanceService],
})
export class FarmFlockPerformanceModule {}
