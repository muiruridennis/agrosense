// insight/insight.module.ts

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { InsightController } from './insight.controller';
import { InsightService } from './insight.service';
import { InsightEngineService } from './insight-engine.service';
import { InsightActionsService } from './insight-actions.service';
import { BenchmarkService } from './benchmark.service';
import { InsightAction } from './entities/insight-actions.entity';
import { INSIGHT_RULES, INSIGHT_RULE_CLASSES } from './rules/rule.registry';
import type { InsightRule } from './rules/rule.types';
import { SignalExtractorService } from './signals/signal-extractor.service';
import { FlockAnalyticsModule } from '../flock-analytics/flock-analytics.module';
import { FlockModule } from '../flock/flock.module';
import { FarmMembersModule } from '../farm-members/farm-members.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([InsightAction]),
    FlockAnalyticsModule,
    FlockModule, // must export FlockService
    FarmMembersModule, // required by FarmAccessGuard
  ],
  controllers: [InsightController],
  providers: [
    InsightService,
    InsightEngineService,
    InsightActionsService,
    SignalExtractorService,
    BenchmarkService,

    // Every rule class is a provider, and the engine receives them as ONE
    // list under INSIGHT_RULES. Add rules in rules/rule.registry.ts only.
    ...INSIGHT_RULE_CLASSES,
    {
      provide: INSIGHT_RULES,
      useFactory: (...rules: InsightRule[]): InsightRule[] => rules,
      inject: [...INSIGHT_RULE_CLASSES],
    },
  ],
  exports: [InsightService, BenchmarkService],
})
export class InsightModule {}