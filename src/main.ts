import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { loadConfig } from './config/config';
import { correlationMiddleware } from './common/correlation';
import { HttpExceptionFilter } from './common/http-exception.filter';
import { StructuredLogger } from './common/logger';
import { createValidationException } from './common/validation';

export async function createApplication() {
  const config = loadConfig();
  process.env.PROXY_HEADER_NAME ||= config.tokenHeader;
  process.env.SECURITY_HEADER_NAME ||= config.accessHeader;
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
  if (config.microservicePath) app.setGlobalPrefix(config.microservicePath);
  const document = new DocumentBuilder()
    .setTitle('Catalogos Divisas')
    .setDescription('Legacy-compatible reference catalogs API')
    .setVersion('1.0')
    .addApiKey({ type: 'apiKey', name: config.tokenHeader, in: 'header' }, 'proxy-token')
    .addApiKey({ type: 'apiKey', name: config.accessHeader, in: 'header' }, 'proxy-access')
    .build();
  SwaggerModule.setup('swagger', app, SwaggerModule.createDocument(app, document), {
    useGlobalPrefix: Boolean(config.microservicePath)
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
