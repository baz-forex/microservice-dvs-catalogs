import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { loadConfig } from './config/config';
import { correlationMiddleware } from './common/correlation';
import { HttpExceptionFilter } from './common/http-exception.filter';
import { StructuredLogger } from './common/logger';
import { createValidationException } from './common/validation';

export async function createApplication() {
  const config = loadConfig();
  process.env.PROXY_HEADER_NAME ||= config.proxyHeaderName;
  process.env.SECURITY_HEADER_NAME ||= config.securityHeaderName;
  const logger = new StructuredLogger();
  const app = await NestFactory.create(AppModule, { logger });
  app.use(correlationMiddleware);
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    forbidUnknownValues: true,
    validationError: { target: false, value: false },
    exceptionFactory: createValidationException
  }));
  app.useGlobalFilters(new HttpExceptionFilter());
  if (config.microservicePrefix) app.setGlobalPrefix(config.microservicePrefix);
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: config.microserviceVersion
  });
  const document = new DocumentBuilder()
    .setTitle('Catalogos Divisas')
    .setDescription('Legacy-compatible reference catalogs API')
    .addServer(`${config.microserviceUrl}${config.microservicePath}`)
    .setVersion('1.0')
    .addApiKey({ type: 'apiKey', name: config.proxyHeaderName, in: 'header' }, 'proxy-token')
    .addApiKey({ type: 'apiKey', name: config.securityHeaderName, in: 'header' }, 'proxy-access')
    .build();
  const swaggerPath = `${config.microservicePath.replace(/^\/+/, '')}/swagger`;
  SwaggerModule.setup(swaggerPath, app, SwaggerModule.createDocument(app, document), {
    useGlobalPrefix: false
  });
  return { app, config, logger };
}

async function bootstrap(): Promise<void> {
  const { app, config, logger } = await createApplication();
  await app.listen(config.port);
  const serviceUrl = `${config.microserviceUrl}${config.microservicePath}`;
  logger.log({ Mensaje: `Microservice running on ${serviceUrl}` });
  logger.log({ Mensaje: `Swagger is running on ${serviceUrl}/swagger` });
}

if (require.main === module) void bootstrap();
