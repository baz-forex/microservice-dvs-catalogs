import { EncryptionMethod } from "@gs/crypto";

const EncryptedField = (target: object, propertyKey: string) => {
  EncryptionMethod("RSA_OAEP")(target, propertyKey);
};

/**
 * Fields protected by the catalog contract. Envelope metadata is intentionally
 * absent so Portal-Divisas status and correlation information stays readable.
 */
export class CatalogRequestEncryption {
  @EncryptionMethod("AES_GCM")
  id?: string;

  @EncryptionMethod("AES_GCM")
  _id?: string;

  @EncryptionMethod("AES_GCM")
  descripcion?: string;

  @EncryptionMethod("AES_GCM")
  activo?: boolean;
}

export class CatalogResponseEncryption {
  @EncryptedField
  id?: string;

  @EncryptedField
  _id?: string;

  @EncryptedField
  descripcion?: string;

  @EncryptedField
  id_cliente_amigo?: string;

  @EncryptedField
  codigoDivisa?: string;

  @EncryptedField
  idTipoOperacion?: string;

  @EncryptedField
  idBitacoraAlta?: string;
}
