import {
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { EncryptionInterceptorV2 } from '@gs/crypto';
import { map } from 'rxjs';

const BASE64_CIPHERTEXT = /^[A-Za-z0-9+/_-]+={0,2}$/;

function isCiphertext(value: unknown): value is string {
  return typeof value === 'string'
    && value.length >= 24
    && value.length % 4 === 0
    && BASE64_CIPHERTEXT.test(value);
}

function isBooleanLiteral(value: unknown): value is 'true' | 'false' {
  return value === 'true' || value === 'false';
}

type CatalogRequest = {
  body?: Record<string, unknown>;
};

const RAW_RESULT_KEY = '__catalogRawResult';

/**
 * Adapts the corporate interceptor to the catalog boolean contract.
 *
 * @gs/crypto decrypts scalar values as strings. The original payload is kept
 * strict by only converting `activo` when its incoming value was ciphertext.
 */
@Injectable()
export class CatalogEncryptionInterceptor implements NestInterceptor {
  constructor(
    private readonly encryptionInterceptor: EncryptionInterceptorV2,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Awaited<ReturnType<EncryptionInterceptorV2['intercept']>>> {
    const request = context.switchToHttp().getRequest<CatalogRequest>();
    const body = request.body;
    const originalActive = body?.activo;
    const encryptedActive = isCiphertext(originalActive);
    const temporarilyRemoved = typeof originalActive === 'string' && !encryptedActive;

    // Let direct string values reach DTO validation unchanged. Otherwise the
    // crypto library would try to decrypt invalid, non-encrypted input first.
    if (temporarilyRemoved && body) delete body.activo;

    const restoreAndContinue: CallHandler = {
      handle: () => {
        const decryptedActive = request.body?.activo;
        if (request.body && temporarilyRemoved) {
          request.body.activo = originalActive;
        } else if (request.body && encryptedActive && isBooleanLiteral(decryptedActive)) {
          request.body.activo = decryptedActive === 'true';
        }
        return next.handle().pipe(
          map(result => this.isPortalResponse(result) ? result : { [RAW_RESULT_KEY]: result })
        );
      },
    };

    try {
      const encrypted = await this.encryptionInterceptor.intercept(context, restoreAndContinue);
      return encrypted.pipe(
        map(result => this.unwrapRawResult(result))
      );
    } catch (error) {
      if (temporarilyRemoved && request.body) request.body.activo = originalActive;
      throw error;
    }
  }

  private isPortalResponse(value: unknown): boolean {
    if (typeof value !== 'object' || value === null) return false;
    const response = value as Record<string, unknown>;
    return typeof response.codigo === 'string'
      && typeof response.mensaje === 'string'
      && typeof response.folio === 'string';
  }

  private unwrapRawResult(value: unknown): unknown {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return value;
    const result = value as Record<string, unknown>;
    return RAW_RESULT_KEY in result ? result[RAW_RESULT_KEY] : value;
  }
}
