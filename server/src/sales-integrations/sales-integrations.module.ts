import { Module } from '@nestjs/common';

import { FlockModule } from '../flock/flock.module';
import { HealthModule } from '../health/health.module';
import { SalesModule } from '../sales/sales.module';
import { SaleFlockAdapter } from './sale-flock.adapter';

/**
 * Connects Sales to the modules it must not import. Import it once in
 * AppModule (anywhere after SalesModule is fine). Like FinanceModule's
 * imports, FlockModule must export FlockService and HealthModule must export
 * TreatmentsService, and neither may import this module or SalesModule.
 *
 * Without it, Sales refuses to link a sale to a flock (fail closed) rather
 * than skip the withdrawal-period check.
 */
@Module({
  imports: [SalesModule, FlockModule, HealthModule],
  providers: [SaleFlockAdapter],
})
export class SalesIntegrationsModule {}
