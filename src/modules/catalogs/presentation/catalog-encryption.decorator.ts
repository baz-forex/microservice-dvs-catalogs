import {
  SetMetadata,
  UseGuards,
  UseInterceptors,
  applyDecorators,
  type Type,
} from '@nestjs/common';
import { KeysGuard } from '@gs/crypto';
import { CatalogEncryptionInterceptor } from './catalog-encryption.interceptor';

export function UseCatalogEncryption(
  decryptionClass: Type<unknown>,
  encryptionClass: Type<unknown>,
): MethodDecorator & ClassDecorator {
  return applyDecorators(
    UseGuards(KeysGuard),
    SetMetadata('decryptionClass', decryptionClass),
    SetMetadata('encryptionClass', encryptionClass),
    UseInterceptors(CatalogEncryptionInterceptor),
  );
}
