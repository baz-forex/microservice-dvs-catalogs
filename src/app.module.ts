import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { HealthModule } from '@gs/health';
import { HealthController } from './health/health.controller';
import { CatalogsModule } from './modules/catalogs/catalogs.module';
import { MetricsInterceptor } from './common/metrics.interceptor';
import { MetricsSink } from './common/metrics';
import { loadConfig } from './config/config';

// @gs/logger starts its file-rotation timers when the package is imported.
// Load it only when AWS logging is explicitly enabled so DEV/tests do not
// retain open handles unnecessarily.
const monitoringModules = process.env.AWS_LOG_ENABLED === 'true'
  ? [require('@gs/logger').MonitoringModule]
  : [];
const config = loadConfig();

@Module({
  imports: [HealthModule, CatalogsModule.register({ database: config.databaseEngine }), ...monitoringModules],
  controllers: [HealthController],
  providers: [MetricsSink, { provide: APP_INTERCEPTOR, useClass: MetricsInterceptor }]
})
export class AppModule {}
