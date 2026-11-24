import { Catch, ExceptionFilter, ArgumentsHost } from '@nestjs/common';
import { HttpCustomException } from '@gs/errors';
import type { Response, Request } from 'express';
import { CatalogsError } from './errors';
import { response } from './response';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();
    if (exception instanceof HttpCustomException) {
      const status = exception.getStatus();
      const code = status === 401 ? 'NO_AUTORIZADO' : status === 403 ? 'NO_PERMITIDO' : status === 404 ? 'SIN_RESULTADOS' : status === 400 ? 'PETICION_INCORRECTA' : 'ERROR_INTERNO';
      const details = Array.isArray(exception.details) ? exception.details : exception.details ? [exception.details] : ['Acceso denegado.'];
      const body = response(code, undefined, details, req.header('x-correlation-id') || undefined);
      this.setErrorHeaders(res, body.codigo, body.mensaje, body.folio, body.info, details);
      res.status(status).json(body);
      return;
    }
    if (exception instanceof CatalogsError) {
      const body = response(exception.code, undefined, exception.details, req.header('x-correlation-id') || undefined);
      this.setErrorHeaders(res, body.codigo, body.mensaje, body.folio, body.info, exception.details);
      res.status(exception.status).json(body);
      return;
    }
    const status = typeof exception === 'object' && exception !== null && 'getStatus' in exception && typeof exception.getStatus === 'function'
      ? exception.getStatus() : 500;
    const details = status === 400
      ? ['El cuerpo de la petición no cumple las validaciones requeridas.']
      : status === 401 || status === 403
        ? ['Acceso denegado.']
        : ['Error no controlado.'];
    const code = status === 400
      ? 'PETICION_INCORRECTA'
      : status === 401
        ? 'NO_AUTORIZADO'
        : status === 403
          ? 'NO_PERMITIDO'
          : 'ERROR_INTERNO';
    const body = response(code, undefined, details, req.header('x-correlation-id') || undefined);
    this.setErrorHeaders(res, body.codigo, body.mensaje, body.folio, body.info, details);
    res.status(status).json(body);
  }

  private setErrorHeaders(res: Response, code: string, message: string, folio: string, info?: string, details?: string[]): void {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.setHeader('x-codigo', code);
    res.setHeader('x-mensaje', message);
    res.setHeader('x-folio', folio);
    if (info) res.setHeader('x-info', info);
    if (details?.length) res.setHeader('x-detalle', details.join(','));
  }
}
