import { Injectable } from '@nestjs/common';
import type { Connection } from 'mongoose';
import type { Collection } from 'mongodb';
import type { CatalogItem, CountryNationality, AgeRange, Currency, OperationContext } from '../domain/models';
import type { CatalogKind, CatalogRepository } from '../domain/ports';
import { mapCatalogDocument } from './catalog.mapper';

const keyMap: Record<CatalogKind, string> = {
  paises: 'catNacionalidades',
  estados: 'catEstados',
  divisas: 'catMonedas',
  identificaciones: 'catIdentificaciones',
  estatusCotizacion: 'catEstatusCotizacion',
  tipoOperacion: 'catTipoOperacion',
  tipoCliente: 'catTipoCliente',
  perfilClienteCampanias: 'catPerfilClienteCampanias',
  tipoLimiteCampanias: 'catTipoLimiteCampanias',
  tipoAcumuladoCampanias: 'catTipoAcumuladoCampanias',
  estatusCampanias: 'catEstatusCampanias',
  rangoEdadesCampanias: 'catRangoEdadesCampanias'
};

@Injectable()
export class DocumentDbCatalogRepository implements CatalogRepository {
  constructor(private readonly connection: Connection) {}

  private collection(kind: CatalogKind): Collection<any> {
    if (!this.connection.db) throw new Error('DocumentDB connection is not ready');
    return this.connection.db.collection(keyMap[kind]);
  }

  async find(kind: CatalogKind): Promise<readonly (CatalogItem | CountryNationality | AgeRange)[]> {
    const collection = this.collection(kind);
    const filter: any = kind === 'divisas'
      ? { _id: { $ne: 'OLP' } }
      : kind === 'identificaciones'
        ? { id_cliente_amigo: { $exists: true } }
        : {};
    const sort: any = kind === 'paises' || kind === 'estados' ? { descripcion: 1 } : { _id: 1 };
    if (kind === 'identificaciones') {
      return (await collection.aggregate([
        { $match: filter },
        { $project: { _id: '$id_cliente_amigo', descripcion: 1, activo: 1 } },
        { $sort: { _id: -1 } }
      ]).toArray()).map(document => mapCatalogDocument(document, kind));
    }
    if (kind === 'estatusCotizacion') {
      return (await collection.aggregate([
        { $project: { _id: 0, descripcion: '$compra.estatus_banca', activo: { $literal: true } } }
      ]).toArray()).map(document => mapCatalogDocument(document, kind));
    }
    return (await collection.find(filter).sort(sort).toArray()).map(document => mapCatalogDocument(document, kind));
  }

  async findCurrency(id: string): Promise<Currency | undefined> {
    const document = await this.collection('divisas').findOne({ _id: id });
    return document
      ? { id, descripcion: String(document.descripcion), activo: Boolean(document.activo), limites: (document.limites || []) as Currency['limites'] }
      : undefined;
  }

  async updateCurrencyStatus(id: string, activo: boolean): Promise<boolean> {
    const result = await this.collection('divisas').updateOne({ _id: id }, { $set: { activo } });
    return result.matchedCount > 0;
  }

  async createCurrency(currency: Currency, _context: OperationContext): Promise<boolean> {
    try {
      await this.collection('divisas').insertOne({
        _id: currency.id,
        descripcion: currency.descripcion,
        activo: false,
        limites: currency.limites
      });
      return true;
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 11000) return false;
      throw error;
    }
  }

  async compensateCurrency(id: string, _context: OperationContext): Promise<boolean> {
    return (await this.collection('divisas').deleteOne({ _id: id })).deletedCount > 0;
  }
}
