import { randomUUID } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import correlator from 'express-correlation-id';

const expressCorrelationMiddleware = correlator();

export const correlationMiddleware = (request: Request, response: Response, next: NextFunction): void => {
  const value = request.header('x-correlation-id') || request.header('x-request-id') || randomUUID();
  if (!request.header('x-correlation-id')) request.headers['x-correlation-id'] = value;
  response.setHeader('x-correlation-id', value);
  response.setHeader('x-request-id', value);
  (request as Request & { correlationId?: string }).correlationId = value;
  expressCorrelationMiddleware(request, response, next);
};
