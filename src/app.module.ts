import './bootstrap-env';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { CatalogsModule } from './modules/catalogs/catalogs.module';
import { CommonModule } from './modules/common';
import { MetricsInterceptor } from './common/metrics.interceptor';
import { MetricsSink } from './common/metrics';
import {
  AllExceptionsFilterProvider,
  ResponseInterceptorProvider,
  SerializerInterceptorProvider
} from './common/providers';
import { configuration, loadConfig } from './config/config';
import { validateEnv } from './validate-env';

// @gs/logger starts its file-rotation timers when the package is imported.
// Load it only when AWS logging is explicitly enabled so DEV/tests do not
// retain open handles unnecessarily.
const monitoringModules = process.env.AWS_LOG_ENABLED === 'true'
  ? [require('@gs/logger').MonitoringModule]
  : [];
const config = loadConfig();

@Module({
  imports: [
    CommonModule,
    CatalogsModule.register({ database: config.databaseEngine }),
    ...monitoringModules,
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [configuration],
      validate: validateEnv
    })
  ],
  providers: [
    AllExceptionsFilterProvider,
    ResponseInterceptorProvider,
    SerializerInterceptorProvider,
    MetricsSink,
    { provide: APP_INTERCEPTOR, useClass: MetricsInterceptor }
  ]
})
export class AppModule {}
